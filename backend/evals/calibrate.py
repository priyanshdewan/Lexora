"""
Measures the minimum scores for the embedding and reranker setup in use, and stores them for the gate.

    python -m evals.calibrate            measure and print
    python -m evals.calibrate --save     also write app/retrieval/calibration.json

Uses only evals/calibration_queries.json. The test questions in dataset.json are never read here.
"""
import argparse
import json
from datetime import date
from pathlib import Path
from typing import List, Tuple

from app.config import Settings
from app.pipeline import BasicRAGPipeline
from app.retrieval.calibration import FILE, setup_name
from app.retrieval.evidence import on_topic, uncovered_topic
from app.schemas.legal import MetadataFilter

QUERIES = Path(__file__).with_name("calibration_queries.json")
# Rerankers whose score means the same from one question to the next. The others only order one list.
ABSOLUTE_SCORES = {"cohere", "cross-encoder"}


def best_cut(answerable: List[float], not_answerable: List[float]) -> Tuple[float, float]:
    """The cut with the fewest mistakes, in the middle of its gap. A wrong answer counts twice a wrong refusal."""
    values = sorted(set(answerable + not_answerable))
    cuts = [values[0]] + [(a + b) / 2 for a, b in zip(values, values[1:])]

    def cost(cut: float) -> float:
        return 2 * sum(s >= cut for s in not_answerable) + sum(s < cut for s in answerable)

    lowest = min(map(cost, cuts))
    cut = [c for c in cuts if cost(c) == lowest][0]
    right = sum(s >= cut for s in answerable) + sum(s < cut for s in not_answerable)
    return round(cut, 4), right / (len(answerable) + len(not_answerable))


def measure(settings: Settings) -> dict:
    pipeline = BasicRAGPipeline(settings)
    pipeline.seed_if_needed()
    where = MetadataFilter(as_of=date.today())
    library = pipeline.usable_chunks(where)
    evidence: Tuple[List[float], List[float]] = ([], [])
    rank: Tuple[List[float], List[float]] = ([], [])
    cases = json.loads(QUERIES.read_text(encoding="utf-8"))
    for case in cases:
        if uncovered_topic(case["query"], library):
            continue  # refused before any score is read
        found = pipeline.retrieve_hybrid(case["query"], metadata_filter=where)
        side = 0 if case["expected_document_id"] else 1
        evidence[side].append(max((r.evidence for r in found if on_topic(case["query"], r.chunk)), default=0.0))
        rank[side].append(max((r.score for r in found), default=0.0))
    cut, accuracy = best_cut(*evidence)
    row = {
        "min_evidence": cut, "min_rank_score": None, "accuracy": round(accuracy, 4), "queries": len(cases),
        "measured_on": date.today().isoformat(),
    }
    if settings.reranker_provider in ABSOLUTE_SCORES:
        row["min_rank_score"], row["rank_accuracy"] = best_cut(*rank)
    return row


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--save", action="store_true")
    args = parser.parse_args()
    cfg = Settings(qdrant_mode="memory")
    result = measure(cfg)
    print(json.dumps({setup_name(cfg): result}, indent=2))
    if args.save:
        data = json.loads(FILE.read_text(encoding="utf-8")) if FILE.exists() else {"setups": {}}
        data["setups"][setup_name(cfg)] = result
        FILE.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
