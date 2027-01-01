"""
Measures the assistant over several runs and averages them:  python -m evals.measure [--runs 15]

Without a language model the same question always gets the same answer, so repeating one run unchanged would
only repeat its numbers. Each run therefore words every question differently: an opening, a closing line,
lower case without punctuation, and a typing mistake are each added by chance. A run's number is its seed.
"""
import argparse
import json
import random
import re
import statistics as st
import time
from concurrent.futures import ProcessPoolExecutor
from datetime import date
from pathlib import Path
from typing import Dict, List, Optional

from app.config import Settings
from app.generation.generator import GroundedLegalGenerator
from app.pipeline import BasicRAGPipeline
from app.schemas.dossier import QueryRequest
from app.workflows.ask import ask, limits_of
from evals.metrics import score_case
from evals.runner import _add, load_dataset

HERE = Path(__file__).parent
SETS = {"unseen": HERE / "unseen_questions.json", "known": HERE / "dataset.json"}
TOP_K = 4
OPENINGS = ["Hello, ", "Please help me. ", "I have a question. ", "Hi, I am a bit confused. ", "Can you tell me this? "]
CLOSINGS = [" Thank you.", " Please explain in simple words.", " I am worried about this.", " Please reply soon."]


def reword(question: str, rng: random.Random) -> str:
    if rng.random() < 0.5:
        words = [m for m in re.finditer(r"[A-Za-z]{5,}", question)]
        if words:
            word = rng.choice(words)
            i = rng.randrange(word.start() + 1, word.end() - 1)
            question = question[:i] + question[i + 1] + question[i] + question[i + 2:]
    if rng.random() < 0.5:
        question = rng.choice(OPENINGS) + question
    if rng.random() < 0.5:
        question += rng.choice(CLOSINGS)
    if rng.random() < 0.5:
        question = re.sub(r"[?.,!]", "", question).lower()
    return question


def one_run(job) -> Dict[str, float]:
    """One pass over one set of questions. Seed None keeps the original wording."""
    name, seed = job
    rng = random.Random(seed)
    cfg = Settings(
        _env_file=None, embedding_provider="local-hash", qdrant_mode="memory", reranker_provider="lexical-tier",
        llm_provider="deterministic",
    )
    pipeline = BasicRAGPipeline(cfg)
    pipeline.seed_if_needed()
    generator = GroundedLegalGenerator(cfg)
    tiers = range(1, 9)
    ranks: List[Optional[int]] = []
    rows, context_right, context_all, context_hit, times = [], 0, 0, [], []
    for case in load_dataset(SETS[name]):
        _add(pipeline, case)
        texts = {
            (c.metadata.document_id, c.metadata.version, c.metadata.section_number): c.text
            for c in pipeline.bm25.all_chunks()
        }
        query = case.query if seed is None else reword(case.query, rng)
        req = QueryRequest(query=query, event_date=case.event_date, state=case.state, top_k=TOP_K)
        began = time.perf_counter()
        dossier = ask(pipeline, generator, req, tiers)
        times.append((time.perf_counter() - began) * 1000)
        rows.append((case, score_case(case, dossier, texts)))
        if case.expected_abstention:
            context_all += len(dossier.sources)  # nothing should have been shown, so every source counts as wrong
        elif case.expected_section:
            wanted = (case.expected_document_id, case.expected_section)
            found = pipeline.retrieve_hybrid(query, top_k=TOP_K, metadata_filter=limits_of(req, tiers))
            places = [(r.chunk.metadata.document_id, r.chunk.metadata.section_number) for r in found]
            ranks.append(places.index(wanted) + 1 if wanted in places else None)
            used = [(s.documentId, s.sectionNumber) for s in dossier.sources]
            context_hit.append(wanted in used)
            context_right += sum(doc == wanted[0] for doc, _ in used)
            context_all += len(used)
        for source in case.added_sources:
            pipeline.remove_document(source.id)

    should = [r for c, r in rows if not c.expected_abstention]
    should_not = [r for c, r in rows if c.expected_abstention]
    answered_right = sum(r.answered for r in should)
    precision = answered_right / max(1, sum(r.answered for _, r in rows))
    recall = answered_right / len(should)
    claims = sum(r.claims for _, r in rows)
    return {
        "answer_accuracy": sum(r.passed for _, r in rows) / len(rows),
        "covered_accuracy": sum(r.passed for r in should) / len(should),
        "refusal_accuracy": sum(r.passed for r in should_not) / len(should_not),
        "answer_precision": precision,
        "answer_recall": recall,
        "answer_f1": 2 * precision * recall / (precision + recall),
        "hit_at_1": sum(r == 1 for r in ranks) / len(ranks),
        "recall_at_4": sum(r is not None for r in ranks) / len(ranks),
        "mrr": sum(1 / r for r in ranks if r) / len(ranks),
        "context_recall": sum(context_hit) / len(context_hit),
        "context_precision": context_right / max(1, context_all),
        "fact_recall": sum(r.facts_found for r in should) / sum(r.facts_expected for r in should),
        "faithfulness": 1 - sum(r.unsupported_claims for _, r in rows) / max(1, claims),
        "median_ms": st.median(times),
        "_failures": [
            {"query": c.query, "problems": r.problems} for c, r in rows if not r.passed
        ] if seed is None else [],
    }


def measure(runs: int) -> dict:
    jobs = [(name, seed) for name in SETS for seed in range(1, runs + 1)]
    with ProcessPoolExecutor(max_workers=5) as pool:
        done = dict(zip(jobs, pool.map(one_run, jobs)))
    report = {"measured_on": date.today().isoformat(), "runs": runs, "setup": "local-hash + lexical-tier, quotes only", "sets": {}}
    for name, path in SETS.items():
        cases = load_dataset(path)
        plain = one_run((name, None))  # alone, so that its timing is not slowed by the other runs
        failures = plain.pop("_failures")
        report["sets"][name] = {
            "questions": len(cases), "should_answer": sum(not c.expected_abstention for c in cases),
            "should_refuse": sum(c.expected_abstention for c in cases),
            "original_wording": {k: round(v, 4) for k, v in plain.items()},
            "failures_original_wording": failures,
            "average": {
                k: {
                    "mean": round(st.mean(v), 4), "sd": round(st.stdev(v), 4) if runs > 1 else 0.0,
                    "min": round(min(v), 4), "max": round(max(v), 4),
                }
                for k in plain if k != "median_ms"
                for v in [[done[name, s][k] for s in range(1, runs + 1)]]
            },
            "each_run_answer_accuracy": [round(done[name, s]["answer_accuracy"], 4) for s in range(1, runs + 1)],
        }
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--runs", type=int, default=15)
    parser.add_argument("--save", action="store_true", help="write evals/statistics.json")
    args = parser.parse_args()
    result = measure(args.runs)
    text = json.dumps(result, indent=2, ensure_ascii=False)
    print(text)
    if args.save:
        (HERE / "statistics.json").write_text(text + "\n", encoding="utf-8")
