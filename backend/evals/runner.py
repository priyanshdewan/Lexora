import json
from pathlib import Path
from typing import List, Optional

from app.config import Settings
from app.generation.generator import GroundedLegalGenerator
from app.pipeline import BasicRAGPipeline
from evals.metrics import EvalCase, EvalCaseResult, EvalSummaryReport, score_case

DEFAULT_DATASET_PATH = Path(__file__).parent / "dataset.json"


def load_dataset(path: Path = DEFAULT_DATASET_PATH) -> List[EvalCase]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return [EvalCase(**item) for item in raw]


def run_evaluation(
    dataset_path: Path = DEFAULT_DATASET_PATH,
    custom_settings: Optional[Settings] = None,
) -> EvalSummaryReport:
    """Runs the curated legal dataset through Hybrid Retrieval + Grounded Generation."""
    cfg = custom_settings or Settings(
        embedding_provider="local-hash",
        qdrant_mode="memory",
        qdrant_collection="lexora_eval",
        reranker_provider="lexical-tier",
        llm_provider="deterministic",
    )
    pipeline = BasicRAGPipeline(cfg)
    if pipeline.store.count() == 0:
        pipeline.seed_initial_corpus()
    generator = GroundedLegalGenerator(cfg)

    cases = load_dataset(dataset_path)
    results: List[EvalCaseResult] = []
    for case in cases:
        retrieved = pipeline.retrieve_hybrid(query=case.query, top_k=4, use_reranker=True)
        dossier = generator.generate(query=case.query, retrieved=retrieved)
        results.append(score_case(case, dossier))

    in_corpus = [r for r in results if not r.expected_abstention]
    out_corpus = [r for r in results if r.expected_abstention]

    def _avg(values: List[float]) -> float:
        return round(sum(values) / len(values), 4) if values else 0.0

    return EvalSummaryReport(
        total_cases=len(results),
        passed_cases=sum(1 for r in results if r.passed),
        mean_context_hit_at_1=_avg([r.context_hit_at_1 for r in in_corpus]),
        mean_context_recall=_avg([r.context_recall for r in in_corpus]),
        mean_faithfulness=_avg([r.faithfulness for r in in_corpus]),
        mean_answer_relevancy=_avg([r.answer_relevancy for r in in_corpus]),
        abstention_accuracy=_avg([r.abstention_correct for r in out_corpus]),
        cases=results,
    )


def try_run_ragas_adapter(report: EvalSummaryReport) -> dict:
    """
    Optional RAGAS / LangSmith integration hook.
    Returns baseline metrics when `ragas` is not installed locally.
    """
    try:
        import ragas  # noqa: F401

        ragas_available = True
    except ImportError:
        ragas_available = False

    return {
        "ragas_installed": ragas_available,
        "summary": report.model_dump(exclude={"cases"}),
    }


if __name__ == "__main__":
    report = run_evaluation()
    print(json.dumps(report.model_dump(), indent=2))
