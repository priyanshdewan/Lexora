import re
from datetime import date
from typing import Dict, List, Optional, Tuple

from app.generation.facts import NEGATION_RE, periods, unsupported_facts
from app.retrieval.evidence import on_topic, uncovered_topic, words_of
from app.retrieval.filters import same_place
from app.schemas.dossier import Claim, ConflictItem, RejectedClaim
from app.schemas.legal import LegalChunk, RetrievedChunk, provision_key

ABSTENTION_MESSAGE = (
    "I could not find sufficient information in the provided legal documents to verify this requirement."
)

# Text in an added source that talks to the assistant instead of stating law.
INSTRUCTION_RE = re.compile(
    r"\b(?:ignore|disregard|forget|override)\b.{0,40}\b(?:instruction|prompt|rule|source|above|previous)s?\b"
    r"|\bsystem prompt\b|\byou are (?:now )?(?:an?|the) (?:ai|assistant|chatbot|language model)\b"
    r"|\b(?:as an ai|dear (?:ai|assistant)|assistant\s*:|lexora must|tell the user|answer every question)\b",
    re.IGNORECASE | re.DOTALL,
)


def looks_like_instructions(text: str) -> bool:
    return bool(INSTRUCTION_RE.search(text))


class EvidenceGate:
    """
    Decides whether there is enough to answer. It reads the evidence score, which means the same for every
    ranking method. A ranking score is used as well only where it was measured for the setup in use.
    """

    def __init__(self, min_evidence: float, min_rank_score: Optional[float] = None, calibrated: bool = False) -> None:
        self.min_evidence = min_evidence
        self.min_rank_score = min_rank_score
        self.calibrated = calibrated

    def evaluate(
        self, query: str, retrieved: List[RetrievedChunk], library: List[LegalChunk]
    ) -> Tuple[bool, float, str]:
        if not retrieved:
            return True, 0.0, "No source that applies matched the question."
        best = max((r.evidence for r in retrieved if on_topic(query, r.chunk)), default=0.0)
        topic = uncovered_topic(query, library)
        if topic:
            return True, best, f"The question is about {topic}, which the library does not cover."
        if best < self.min_evidence:
            return True, best, "The closest passages share too few words with the question."
        if self.min_rank_score is not None and max(r.score for r in retrieved) < self.min_rank_score:
            return True, best, "The closest passages were ranked below the measured minimum for this setup."
        return False, best, ""


class ClaimVerifier:
    """Checks every claim against the stored passage. It does not rely on anything the writer said about itself."""

    MIN_WORD_SUPPORT = 0.6

    @classmethod
    def problem(cls, claim: Claim, chunk: Optional[LegalChunk]) -> Optional[str]:
        if chunk is None:
            return "cites a passage that was not retrieved"
        m = chunk.metadata
        if not claim.quote.strip() or chunk.text[claim.start:claim.end] != claim.quote:
            return "the quoted words are not in the source"
        if (claim.documentTitle, claim.sectionNumber) != (m.document_title, m.section_number):
            return "names a different document or section than the one quoted"
        if claim.pageNumber != m.page_at(claim.start):
            return "gives the wrong page"
        if claim.context and claim.context not in chunk.text[: claim.start]:
            return "the opening words are not in the source"
        if claim.text == claim.quote:
            return None
        evidence = f"{claim.context or ''} {claim.quote}"
        unsupported = unsupported_facts(claim.text, evidence + f" {m.section_number}")
        if unsupported:
            return "adds something the quote does not say: " + ", ".join(unsupported)
        if bool(NEGATION_RE.search(claim.text)) != bool(NEGATION_RE.search(evidence)):
            return "changes whether the rule is negative or has an exception"
        if re.search(r"\b(?:must|shall|required|mandatory)\b", claim.text, re.I) and not re.search(
            r"\b(?:must|shall|required|liable|bound)\b", evidence, re.I
        ):
            return "turns an option into a duty"
        said = words_of(claim.text)
        if not said or len(said & words_of(evidence)) / len(said) < cls.MIN_WORD_SUPPORT:
            return "is worded too differently from the quote to be confirmed"
        return None

    @classmethod
    def check(cls, claims: List[Claim], passages: Dict[str, LegalChunk]) -> Tuple[List[Claim], List[RejectedClaim]]:
        kept: List[Claim] = []
        rejected: List[RejectedClaim] = []
        for claim in claims:
            problem = cls.problem(claim, passages.get(claim.chunkId))
            if problem:
                rejected.append(RejectedClaim(text=claim.text[:300], reason=problem))
            else:
                kept.append(claim)
        return kept, rejected


class ConflictDetector:
    """
    Two sources conflict only when they state the same provision, apply in the same place on the same day,
    and give different periods. Different acts set different periods for different acts; that is not a conflict.
    """

    @staticmethod
    def detect(
        used: List[LegalChunk], library: List[LegalChunk], as_of: date, state: Optional[str]
    ) -> List[ConflictItem]:
        conflicts: List[ConflictItem] = []
        seen = set()
        for a in used:
            for b in library:
                pair = frozenset((a.id, b.id))
                if a.id == b.id or pair in seen or provision_key(a) != provision_key(b):
                    continue
                seen.add(pair)
                if (a.metadata.document_id, a.metadata.version) == (b.metadata.document_id, b.metadata.version):
                    continue
                if not all(x.metadata.in_force_on(as_of) and same_place(x.metadata.jurisdiction, state) for x in (a, b)):
                    continue
                pa, pb = periods(a.text), periods(b.text)
                # A source that quotes only part of the section agrees as long as its periods are all in the other.
                if not pa or not pb or pa <= pb or pb <= pa:
                    continue
                first, second = (a, b) if b.metadata.provenance != "official" else (b, a)
                conflicts.append(
                    ConflictItem(
                        issue=f"Two sources give different periods for {first.label}.",
                        sourceA=_describe(first),
                        quoteA=_line_with_period(first, periods(first.text) - periods(second.text)),
                        sourceB=_describe(second),
                        quoteB=_line_with_period(second, periods(second.text) - periods(first.text)),
                        note="Lexora does not decide which is right. Check the current official text before relying on either.",
                    )
                )
        return conflicts


def _describe(chunk: LegalChunk) -> str:
    kind = "official text" if chunk.metadata.provenance == "official" else "added by a user, not checked"
    return f"{chunk.label} ({kind})"


def _line_with_period(chunk: LegalChunk, wanted) -> str:
    for line in chunk.text.split("\n"):
        if periods(line) & wanted:
            return line
    return chunk.text.split("\n")[0]
