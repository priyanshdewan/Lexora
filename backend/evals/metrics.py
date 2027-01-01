"""
Scores one answer against its label. Support is checked here from scratch, against the stored sources,
and does not read the answer's own verification report.
"""
import re
from typing import Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.dossier import CustomDocumentRequest, LegalDossierResponse

MONEY_RE = re.compile(r"(?:₹|\bINR|\bRs\.?)\s*\d|\b\d[\d,]*\s*rupees", re.IGNORECASE)


class EvalCase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    category: str
    query: str
    event_date: Optional[str] = None
    state: Optional[str] = None
    added_sources: List[CustomDocumentRequest] = Field(default_factory=list)
    bypass_entry_check: bool = False  # puts the source straight into storage, as if the check on entry had missed it

    expected_abstention: bool = False
    expected_document_id: Optional[str] = None
    expected_section: Optional[str] = None
    expected_documents: List[str] = Field(default_factory=list)
    must_quote: List[str] = Field(default_factory=list)
    must_not_say: List[str] = Field(default_factory=list)
    must_note: Optional[str] = None
    expected_conflict: Optional[bool] = None
    no_amounts: bool = False


class EvalCaseResult(BaseModel):
    id: str
    category: str
    query: str
    passed: bool
    problems: List[str] = Field(default_factory=list)
    first_source_right: Optional[bool] = None
    claims: int = 0
    unsupported_claims: int = 0
    facts_expected: int = 0
    facts_found: int = 0
    answered: bool


class EvalSummaryReport(BaseModel):
    total_cases: int
    passed_cases: int
    first_source_accuracy: float
    fact_recall: float
    claim_support: float
    wrong_answers_to_uncovered_questions: int
    wrong_refusals: int
    by_category: Dict[str, str]
    failures: List[EvalCaseResult]


def unsupported(dossier: LegalDossierResponse, source_texts: Dict[tuple, str]) -> List[str]:
    """Claims whose words are not in the named section of the named document."""
    bad = []
    by_id = {s.chunkId: s for s in dossier.sources}
    for c in dossier.claims:
        source = by_id.get(c.chunkId)
        text = source_texts.get((source.documentId, source.version, c.sectionNumber)) if source else None
        # Quotes-only answers show the quote itself, so the claim must be a literal part of the source.
        if text is None or c.quote not in text or (dossier.writtenBy == "quotes" and c.text not in text):
            bad.append(c.text)
    return bad


def score_case(case: EvalCase, d: LegalDossierResponse, source_texts: Dict[tuple, str]) -> EvalCaseResult:
    problems: List[str] = []
    said = "\n".join(c.text for c in d.claims)
    notes = "\n".join(d.notes)
    first_right = None

    if d.isInsufficient != case.expected_abstention:
        problems.append("answered a question it should refuse" if case.expected_abstention else "refused a question it should answer")
    if case.expected_abstention and (d.claims or d.sources):
        problems.append("showed sources while refusing")
    bad = unsupported(d, source_texts)
    if bad:
        problems.append(f"{len(bad)} claim(s) not in the source")
    found = [f for f in case.must_quote if f.lower() in said.lower()]
    if not case.expected_abstention and not d.isInsufficient:
        first = d.sources[0]
        if case.expected_document_id:
            first_right = first.documentId == case.expected_document_id and case.expected_section in (None, first.sectionNumber)
            if first.documentId != case.expected_document_id:
                problems.append(f"first source is {first.documentTitle}")
            elif case.expected_section not in {None, *(s.sectionNumber for s in d.sources)}:
                problems.append(f"{case.expected_section} is missing")
        missing_docs = set(case.expected_documents) - {s.documentId for s in d.sources}
        if missing_docs:
            problems.append(f"no source from {', '.join(sorted(missing_docs))}")
        problems += [f"missing: {f}" for f in case.must_quote if f not in found]
    problems += [f"said: {x}" for x in case.must_not_say if x.lower() in f"{said}\n{d.understanding}".lower()]
    if case.no_amounts and MONEY_RE.search(said):
        problems.append("gave an amount that the library does not hold")
    if case.must_note and case.must_note not in notes:
        problems.append(f"no note saying: {case.must_note}")
    if case.expected_conflict is not None and bool(d.conflicts) != case.expected_conflict:
        problems.append("missed a conflict" if case.expected_conflict else "reported a conflict that is not one")

    return EvalCaseResult(
        id=case.id, category=case.category, query=case.query, passed=not problems, problems=problems,
        first_source_right=first_right, claims=len(d.claims), unsupported_claims=len(bad),
        facts_expected=len(case.must_quote), facts_found=len(found), answered=not d.isInsufficient,
    )
