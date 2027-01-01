import re
from typing import Dict, Iterable, List, TypedDict

from langgraph.graph import END, StateGraph

from app.generation.generator import GroundedLegalGenerator
from app.pipeline import BasicRAGPipeline
from app.retrieval.evidence import evidence_score
from app.schemas.dossier import LegalDossierResponse, QueryRequest
from app.schemas.legal import MetadataFilter, RetrievedChunk
from app.workflows.ask import limits_of


class LegalWorkflowState(TypedDict, total=False):
    query: str
    top_k: int
    where: MetadataFilter
    sub_queries: List[str]
    found: List[RetrievedChunk]
    dossier: LegalDossierResponse
    trace: List[str]


def _count(n: int, thing: str) -> str:
    return f"{n} {thing}{'' if n == 1 else 's'}"


def decompose_query(query: str) -> List[str]:
    """The whole question first, then its separate parts, so that each part gets its own search."""
    cleaned = query.strip()
    if not cleaned:
        return []
    parts = [
        p.strip()
        for p in re.split(r"[;?]|\b(?:and also|furthermore|additionally)\b", cleaned, flags=re.IGNORECASE)
        if len(p.strip()) >= 12
    ]
    wanted = list(dict.fromkeys([cleaned, *(p for p in parts if p.lower() != cleaned.rstrip("?").lower())]))
    return wanted[:3]


def merge_by_rank(lists: List[List[RetrievedChunk]], query: str, limit: int) -> List[RetrievedChunk]:
    """
    Scores from different searches are not comparable, so results are merged by their place in each list.
    Evidence is measured again, against the whole question.
    """
    points: Dict[str, float] = {}
    items: Dict[str, RetrievedChunk] = {}
    for results in lists:
        for rank, item in enumerate(results, start=1):
            points[item.chunk.id] = points.get(item.chunk.id, 0.0) + 1.0 / (60 + rank)
            items.setdefault(item.chunk.id, item)
    ordered = sorted(items.values(), key=lambda r: points[r.chunk.id], reverse=True)[:limit]
    return [r.model_copy(update={"evidence": evidence_score(query, r.chunk)}) for r in ordered]


class LegalWorkflowRunner:
    """split the question -> search for each part -> answer from checked quotes"""

    def __init__(self, pipeline: BasicRAGPipeline, generator: GroundedLegalGenerator) -> None:
        self.pipeline = pipeline
        self.generator = generator
        builder = StateGraph(LegalWorkflowState)
        builder.add_node("split", self._split)
        builder.add_node("search", self._search)
        builder.add_node("answer", self._answer)
        builder.set_entry_point("split")
        builder.add_edge("split", "search")
        builder.add_edge("search", "answer")
        builder.add_edge("answer", END)
        self.graph = builder.compile()

    @staticmethod
    def _split(state: LegalWorkflowState) -> Dict:
        parts = decompose_query(state["query"])
        return {"sub_queries": parts, "trace": [f"Split the question into {_count(len(parts), 'part')}" if len(parts) > 1 else "Read the question as one part"]}

    def _search(self, state: LegalWorkflowState) -> Dict:
        lists = [
            self.pipeline.retrieve_hybrid(q, top_k=state["top_k"], metadata_filter=state["where"])
            for q in state["sub_queries"]
        ]
        # With one search its own ranking stands; only several lists need merging.
        found = lists[0] if len(lists) == 1 else merge_by_rank(lists, state["query"], state["top_k"])
        return {"found": found, "trace": [*state["trace"], f"Found {_count(len(found), 'passage')}"]}

    def _answer(self, state: LegalWorkflowState) -> Dict:
        dossier = self.generator.answer(self.pipeline, state["query"], state["found"], state["where"])
        v = dossier.verification
        last = (
            f"Did not answer: {v.abstentionReason}" if dossier.isInsufficient
            else f"Checked {_count(v.checkedClaims, 'statement')} against {_count(len(dossier.sources), 'source')}; {v.supportedClaims} matched"
        )
        return {"dossier": dossier, "trace": [*state["trace"], last]}

    def run(self, req: QueryRequest, tiers: Iterable[int]) -> LegalWorkflowState:
        return self.graph.invoke({"query": req.query, "top_k": req.top_k, "where": limits_of(req, tiers), "trace": []})
