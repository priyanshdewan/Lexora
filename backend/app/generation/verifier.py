import re
from typing import List, Set, Tuple

from app.schemas.dossier import ConflictItem, ProcedureStep
from app.schemas.legal import RetrievedChunk

ABSTENTION_MESSAGE = (
    "I could not find sufficient information in the provided legal documents "
    "to verify this requirement."
)

STOPWORDS: Set[str] = {
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
    "have", "has", "had", "not", "but", "what", "which", "when", "where", "how",
    "can", "will", "into", "under", "about", "there", "their", "your", "our",
    "you", "need", "should", "would", "could", "does", "did", "been", "being",
    "also", "any", "all", "one", "two", "days", "date", "file", "filing", "law",
    "legal", "process", "procedure", "document", "documents", "india", "indian",
}

DEADLINE_PATTERN_RE = re.compile(
    r"\b(\d+\s*(?:day|days|month|months|year|years|hour|hours))\b",
    re.IGNORECASE,
)


def _content_tokens(text: str) -> Set[str]:
    return {
        tok
        for tok in re.findall(r"[a-z0-9]+", text.lower())
        if len(tok) > 2 and tok not in STOPWORDS
    }


class AbstentionGate:
    """Prevents hallucination by abstaining when retrieved evidence is weak or off-corpus."""

    def __init__(self, min_score: float = 0.28, min_coverage: float = 0.15) -> None:
        self.min_score = min_score
        self.min_coverage = min_coverage

    def evaluate(
        self,
        query: str,
        retrieved: List[RetrievedChunk],
    ) -> Tuple[bool, float, float, str]:
        if not retrieved:
            return True, 0.0, 0.0, "No statutory documents matched the query."

        top_score = max(r.score for r in retrieved)
        q_tokens = _content_tokens(query)
        corpus_tokens: Set[str] = set()
        for r in retrieved:
            corpus_tokens |= _content_tokens(
                f"{r.chunk.metadata.document_title} {r.chunk.metadata.section_number} "
                f"{r.chunk.metadata.section_title} {r.chunk.text}"
            )

        coverage = (len(q_tokens & corpus_tokens) / len(q_tokens)) if q_tokens else 1.0

        if top_score < self.min_score:
            return (
                True,
                round(top_score, 4),
                round(coverage, 4),
                f"Top retrieval confidence ({top_score:.2f}) fell below threshold ({self.min_score:.2f}).",
            )

        if q_tokens and coverage < self.min_coverage:
            return (
                True,
                round(top_score, 4),
                round(coverage, 4),
                f"Query term grounding coverage ({coverage:.2%}) fell below threshold ({self.min_coverage:.0%}).",
            )

        return False, round(top_score, 4), round(coverage, 4), ""


class CitationVerifier:
    """Verifies that every procedure step cites a real retrieved statutory source."""

    @staticmethod
    def verify_steps(
        steps: List[ProcedureStep],
        retrieved: List[RetrievedChunk],
    ) -> Tuple[List[str], List[str]]:
        allowed_keys: Set[str] = set()
        for r in retrieved:
            m = r.chunk.metadata
            allowed_keys.add(m.section_number.lower())
            allowed_keys.add(m.document_title.lower())

        verified: List[str] = []
        unverified: List[str] = []

        for step in steps:
            src_lower = step.source.lower()
            if any(key and key in src_lower for key in allowed_keys):
                if step.source not in verified:
                    verified.append(step.source)
            else:
                if step.source not in unverified:
                    unverified.append(step.source)

        return verified, unverified


class ConflictDetector:
    """Detects cross-statutory timeline or forum discrepancies across retrieved chunks."""

    @staticmethod
    def detect(retrieved: List[RetrievedChunk]) -> List[ConflictItem]:
        conflicts: List[ConflictItem] = []
        if len(retrieved) < 2:
            return conflicts

        # Compare deadlines across distinct statutory acts
        by_doc = {}
        for r in retrieved:
            doc_id = r.chunk.metadata.document_id
            if doc_id not in by_doc:
                by_doc[doc_id] = r

        doc_list = list(by_doc.values())
        if len(doc_list) < 2:
            return conflicts

        for i in range(len(doc_list)):
            for j in range(i + 1, len(doc_list)):
                a, b = doc_list[i], doc_list[j]
                a_times = {
                    t.lower()
                    for t in DEADLINE_PATTERN_RE.findall(a.chunk.metadata.deadlines or "")
                }
                b_times = {
                    t.lower()
                    for t in DEADLINE_PATTERN_RE.findall(b.chunk.metadata.deadlines or "")
                }
                if a_times and b_times and a_times.isdisjoint(b_times):
                    a_label = f"{a.chunk.metadata.document_title} ({a.chunk.metadata.section_number})"
                    b_label = f"{b.chunk.metadata.document_title} ({b.chunk.metadata.section_number})"
                    conflicts.append(
                        ConflictItem(
                            issue=(
                                f"Differing statutory timelines detected: "
                                f"{', '.join(sorted(a_times))} vs {', '.join(sorted(b_times))}."
                            ),
                            sourceA=a_label,
                            sourceB=b_label,
                            recommendation=(
                                f"Follow the stricter deadline and confirm applicability of Tier "
                                f"{min(a.chunk.metadata.tier, b.chunk.metadata.tier)} primary statute "
                                f"with the competent forum registry."
                            ),
                        )
                    )
                    if len(conflicts) >= 2:
                        return conflicts

        return conflicts
