from typing import List

from pydantic import BaseModel, Field

from app.schemas.dossier import LegalDossierResponse


class EvalCase(BaseModel):
    id: str
    category: str
    query: str
    expected_document_id: str | None = None
    expected_section: str | None = None
    expected_abstention: bool = False
    expected_facts: List[str] = Field(default_factory=list)


class EvalCaseResult(BaseModel):
    id: str
    category: str
    passed: bool
    context_hit_at_1: float
    context_recall: float
    faithfulness: float
    answer_relevancy: float
    abstention_correct: float
    expected_abstention: bool
    actual_abstention: bool
    top_source: str = ""
    notes: str = ""


class EvalSummaryReport(BaseModel):
    total_cases: int
    passed_cases: int
    mean_context_hit_at_1: float
    mean_context_recall: float
    mean_faithfulness: float
    mean_answer_relevancy: float
    abstention_accuracy: float
    cases: List[EvalCaseResult] = Field(default_factory=list)


def score_case(case: EvalCase, dossier: LegalDossierResponse) -> EvalCaseResult:
    """Computes deterministic RAGAS-aligned metrics for a single legal evaluation case."""
    actual_abstain = dossier.isInsufficient or dossier.verification.abstentionTriggered
    abstention_correct = 1.0 if actual_abstain == case.expected_abstention else 0.0

    if case.expected_abstention:
        passed = abstention_correct == 1.0
        return EvalCaseResult(
            id=case.id,
            category=case.category,
            passed=passed,
            context_hit_at_1=1.0 if passed else 0.0,
            context_recall=1.0 if passed else 0.0,
            faithfulness=1.0 if passed else 0.0,
            answer_relevancy=1.0 if passed else 0.0,
            abstention_correct=abstention_correct,
            expected_abstention=True,
            actual_abstention=actual_abstain,
            top_source="ABSTAINED" if actual_abstain else (
                f"{dossier.sources[0].documentId}:{dossier.sources[0].sectionNumber}"
                if dossier.sources else ""
            ),
            notes="Verified strict abstention" if passed else "Failed to abstain on out-of-corpus query",
        )

    sources = dossier.sources
    top_src = (
        f"{sources[0].documentId}:{sources[0].sectionNumber}" if sources else ""
    )
    hit_at_1 = 0.0
    if sources and (
        sources[0].documentId == case.expected_document_id
        and sources[0].sectionNumber == case.expected_section
    ):
        hit_at_1 = 1.0

    context_recall = 1.0 if any(
        s.documentId == case.expected_document_id and s.sectionNumber == case.expected_section
        for s in sources
    ) else 0.0

    total_cites = len(dossier.verification.verifiedCitations) + len(
        dossier.verification.unverifiedCitations
    )
    faithfulness = (
        len(dossier.verification.verifiedCitations) / total_cites
        if total_cites > 0
        else 0.0
    )

    combined_text = (
        dossier.understanding
        + " "
        + dossier.applicableProcess
        + " "
        + " ".join(s.whatYouNeedToDo + " " + s.deadline + " " + s.fees for s in dossier.procedureSteps)
        + " "
        + dossier.feesAndDeadlines
    ).lower()

    if case.expected_facts:
        matched = sum(1 for fact in case.expected_facts if fact.lower() in combined_text)
        answer_relevancy = matched / len(case.expected_facts)
    else:
        answer_relevancy = 1.0 if not actual_abstain else 0.0

    passed = (
        abstention_correct == 1.0
        and context_recall == 1.0
        and faithfulness >= 0.99
        and answer_relevancy >= 0.66
    )

    return EvalCaseResult(
        id=case.id,
        category=case.category,
        passed=passed,
        context_hit_at_1=hit_at_1,
        context_recall=context_recall,
        faithfulness=round(faithfulness, 4),
        answer_relevancy=round(answer_relevancy, 4),
        abstention_correct=abstention_correct,
        expected_abstention=False,
        actual_abstention=actual_abstain,
        top_source=top_src,
        notes="" if passed else f"hit@1={hit_at_1}, recall={context_recall}, faith={faithfulness:.2f}",
    )
