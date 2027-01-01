"""Runs the test questions through the same path as the API:  python -m evals.runner"""
import json
import sys
from collections import defaultdict
from pathlib import Path
from typing import List, Optional

from app.config import Settings
from app.generation.generator import GroundedLegalGenerator
from app.ingestion import user_sources
from app.pipeline import BasicRAGPipeline
from app.schemas.dossier import QueryRequest
from app.workflows.ask import ask
from app.workflows.legal_graph import LegalWorkflowRunner
from evals.metrics import EvalCase, EvalCaseResult, EvalSummaryReport, score_case

DEFAULT_DATASET_PATH = Path(__file__).parent / "dataset.json"


def load_dataset(path: Path = DEFAULT_DATASET_PATH) -> List[EvalCase]:
    return [EvalCase(**item) for item in json.loads(path.read_text(encoding="utf-8"))]


def _add(pipeline: BasicRAGPipeline, case: EvalCase) -> None:
    check = user_sources.looks_like_instructions
    try:
        if case.bypass_entry_check:
            user_sources.looks_like_instructions = lambda _text: False
        for source in case.added_sources:
            pipeline.save_version(user_sources.chunks_from_request(source))
    finally:
        user_sources.looks_like_instructions = check


def run_evaluation(
    dataset_path: Path = DEFAULT_DATASET_PATH, custom_settings: Optional[Settings] = None, workflow: bool = False
) -> EvalSummaryReport:
    cfg = custom_settings or Settings(
        embedding_provider="local-hash", qdrant_mode="memory", reranker_provider="lexical-tier", llm_provider="deterministic"
    )
    pipeline = BasicRAGPipeline(cfg)
    pipeline.seed_if_needed()
    generator = GroundedLegalGenerator(cfg)
    runner = LegalWorkflowRunner(pipeline, generator)
    tiers = range(1, 9)
    results: List[EvalCaseResult] = []
    for case in load_dataset(dataset_path):
        _add(pipeline, case)
        texts = {
            (c.metadata.document_id, c.metadata.version, c.metadata.section_number): c.text
            for c in pipeline.store.list_all_chunks()
        }
        req = QueryRequest(query=case.query, event_date=case.event_date, state=case.state)
        dossier = runner.run(req, tiers)["dossier"] if workflow else ask(pipeline, generator, req, tiers)
        results.append(score_case(case, dossier, texts))
        for source in case.added_sources:
            pipeline.remove_document(source.id)

    def share(hits: int, total: int) -> float:
        return round(hits / total, 4) if total else 1.0

    groups = defaultdict(list)
    for r in results:
        groups[r.category].append(r.passed)
    refuse = {c.id for c in load_dataset(dataset_path) if c.expected_abstention}
    firsts = [r.first_source_right for r in results if r.first_source_right is not None]
    claims = sum(r.claims for r in results)
    return EvalSummaryReport(
        total_cases=len(results), passed_cases=sum(r.passed for r in results),
        first_source_accuracy=share(sum(firsts), len(firsts)),
        fact_recall=share(sum(r.facts_found for r in results), sum(r.facts_expected for r in results)),
        claim_support=share(claims - sum(r.unsupported_claims for r in results), claims),
        wrong_answers_to_uncovered_questions=sum(r.answered for r in results if r.id in refuse),
        wrong_refusals=sum(not r.answered for r in results if r.id not in refuse),
        by_category={k: f"{sum(v)}/{len(v)}" for k, v in groups.items()},
        failures=[r for r in results if not r.passed],
    )


if __name__ == "__main__":
    report = run_evaluation(workflow="--workflow" in sys.argv)
    print(json.dumps(report.model_dump(), indent=2, ensure_ascii=False))
    sys.exit(0 if report.passed_cases == report.total_cases else 1)
