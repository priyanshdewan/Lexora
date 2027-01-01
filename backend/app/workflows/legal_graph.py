import re
from typing import Dict, List, Optional, TypedDict

from langgraph.graph import END, StateGraph

from app.generation.generator import GroundedLegalGenerator
from app.pipeline import BasicRAGPipeline
from app.schemas.dossier import LegalDossierResponse
from app.schemas.legal import MetadataFilter, RetrievedChunk

# Statutory cross-reference map for deterministic multi-hop follow-up retrieval
CROSS_REF_HOPS: Dict[str, str] = {
    "Section 138": "Section 142 cognizance territorial jurisdiction complaint",
    "Section 35": "Section 69 limitation period two years Section 41 appeal",
    "Section 106": "Section 108 restoration of possession civil eviction suit",
    "Section 18": "Section 21 opposition Form TM-O four months",
    "Section 7": "Section 10A Form INC-20A commencement of business",
    "Section 6": "Section 19 First Appeal Second Appeal CIC",
}


class LegalWorkflowState(TypedDict, total=False):
    query: str
    top_k: int
    metadata_filter: Optional[MetadataFilter]
    sub_queries: List[str]
    hop1_chunks: List[RetrievedChunk]
    hop2_chunks: List[RetrievedChunk]
    retrieved_chunks: List[RetrievedChunk]
    dossier: LegalDossierResponse
    hops_completed: int
    trace: List[str]


def decompose_query(query: str) -> List[str]:
    """Splits compound legal queries into focused sub-queries for multi-hop retrieval."""
    cleaned = query.strip()
    if not cleaned:
        return []

    parts = [
        p.strip()
        for p in re.split(r"[;?]|\b(?:and also|furthermore|additionally)\b", cleaned, flags=re.IGNORECASE)
        if len(p.strip()) >= 12
    ]
    if not parts:
        return [cleaned]

    # Always keep full query first if decomposition yielded multiple short clauses
    sub_queries: List[str] = [cleaned]
    for p in parts:
        if p.lower() != cleaned.lower() and p not in sub_queries:
            sub_queries.append(p)
        if len(sub_queries) >= 3:
            break
    return sub_queries


def _dedupe_merge(chunks: List[RetrievedChunk], limit: int) -> List[RetrievedChunk]:
    best: Dict[str, RetrievedChunk] = {}
    for item in chunks:
        cid = item.chunk.id
        if cid not in best or item.score > best[cid].score:
            best[cid] = item
    return sorted(best.values(), key=lambda r: r.score, reverse=True)[:limit]


class LegalWorkflowRunner:
    """
    Phase 5 LangGraph stateful workflow:
      decompose -> retrieve_hop1 -> retrieve_hop2 (cross-refs) -> synthesize
    """

    def __init__(
        self,
        pipeline: BasicRAGPipeline,
        generator: GroundedLegalGenerator,
    ) -> None:
        self.pipeline = pipeline
        self.generator = generator
        self.graph = self._build_graph()

    def _build_graph(self):
        builder = StateGraph(LegalWorkflowState)
        builder.add_node("decompose", self._decompose_node)
        builder.add_node("retrieve_hop1", self._retrieve_hop1_node)
        builder.add_node("retrieve_hop2", self._retrieve_hop2_node)
        builder.add_node("synthesize", self._synthesize_node)

        builder.set_entry_point("decompose")
        builder.add_edge("decompose", "retrieve_hop1")
        builder.add_edge("retrieve_hop1", "retrieve_hop2")
        builder.add_edge("retrieve_hop2", "synthesize")
        builder.add_edge("synthesize", END)
        return builder.compile()

    @staticmethod
    def _decompose_node(state: LegalWorkflowState) -> Dict:
        sub_queries = decompose_query(state["query"])
        trace = list(state.get("trace", []))
        trace.append(f"decompose: {len(sub_queries)} sub-query(ies)")
        return {"sub_queries": sub_queries, "trace": trace}

    def _retrieve_hop1_node(self, state: LegalWorkflowState) -> Dict:
        top_k = state.get("top_k", 4)
        meta_filter = state.get("metadata_filter")
        all_hits: List[RetrievedChunk] = []
        for sq in state.get("sub_queries", [state["query"]]):
            all_hits.extend(
                self.pipeline.retrieve_hybrid(
                    query=sq,
                    top_k=top_k,
                    metadata_filter=meta_filter,
                    use_reranker=True,
                )
            )
        hop1 = _dedupe_merge(all_hits, limit=max(top_k, 4))
        trace = list(state.get("trace", []))
        trace.append(f"retrieve_hop1: {len(hop1)} unique chunk(s)")
        return {"hop1_chunks": hop1, "hops_completed": 1, "trace": trace}

    def _retrieve_hop2_node(self, state: LegalWorkflowState) -> Dict:
        hop1 = state.get("hop1_chunks", [])
        top_k = state.get("top_k", 4)
        meta_filter = state.get("metadata_filter")

        followup_queries: List[str] = []
        for item in hop1[:2]:
            sec = item.chunk.metadata.section_number
            if sec in CROSS_REF_HOPS:
                followup_queries.append(CROSS_REF_HOPS[sec])

        hop2: List[RetrievedChunk] = []
        for fq in followup_queries:
            hop2.extend(
                self.pipeline.retrieve_hybrid(
                    query=fq,
                    top_k=2,
                    metadata_filter=meta_filter,
                    use_reranker=True,
                )
            )

        merged = _dedupe_merge([*hop1, *hop2], limit=max(top_k, 4))
        trace = list(state.get("trace", []))
        trace.append(
            f"retrieve_hop2: {len(followup_queries)} cross-ref hop(s), {len(merged)} merged chunk(s)"
        )
        return {
            "hop2_chunks": hop2,
            "retrieved_chunks": merged,
            "hops_completed": 2 if followup_queries else 1,
            "trace": trace,
        }

    def _synthesize_node(self, state: LegalWorkflowState) -> Dict:
        dossier = self.generator.generate(
            query=state["query"],
            retrieved=state.get("retrieved_chunks", []),
        )
        trace = list(state.get("trace", []))
        trace.append(
            "synthesize: abstained" if dossier.isInsufficient else "synthesize: dossier verified"
        )
        return {"dossier": dossier, "trace": trace}

    def run(
        self,
        query: str,
        top_k: int = 4,
        metadata_filter: Optional[MetadataFilter] = None,
    ) -> LegalWorkflowState:
        return self.graph.invoke(
            {
                "query": query,
                "top_k": top_k,
                "metadata_filter": metadata_filter,
                "trace": [],
            }
        )
