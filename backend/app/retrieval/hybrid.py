from typing import Dict, List

from app.schemas.legal import LegalChunk, RetrievedChunk


def reciprocal_rank_fusion(
    dense_results: List[RetrievedChunk],
    bm25_results: List[RetrievedChunk],
    k: int = 60,
    dense_weight: float = 1.0,
    bm25_weight: float = 1.0,
) -> List[RetrievedChunk]:
    """
    Merges dense and BM25 rankings using weighted Reciprocal Rank Fusion (RRF):
        score(d) = sum_r ( weight_r / (k + rank_r(d)) )
    """
    fused_scores: Dict[str, float] = {}
    chunks: Dict[str, LegalChunk] = {}
    dense_ranks: Dict[str, int] = {}
    bm25_ranks: Dict[str, int] = {}

    for rank, item in enumerate(dense_results, start=1):
        cid = item.chunk.id
        chunks[cid] = item.chunk
        dense_ranks[cid] = rank
        fused_scores[cid] = fused_scores.get(cid, 0.0) + (dense_weight / (k + rank))

    for rank, item in enumerate(bm25_results, start=1):
        cid = item.chunk.id
        chunks[cid] = item.chunk
        bm25_ranks[cid] = rank
        fused_scores[cid] = fused_scores.get(cid, 0.0) + (bm25_weight / (k + rank))

    ranked_ids = sorted(fused_scores.keys(), key=lambda cid: fused_scores[cid], reverse=True)

    results: List[RetrievedChunk] = []
    for cid in ranked_ids:
        in_dense = cid in dense_ranks
        in_bm25 = cid in bm25_ranks
        source = "hybrid" if (in_dense and in_bm25) else ("dense" if in_dense else "bm25")
        results.append(
            RetrievedChunk(
                chunk=chunks[cid],
                score=float(fused_scores[cid]),
                retrieval_source=source,
                dense_rank=dense_ranks.get(cid),
                bm25_rank=bm25_ranks.get(cid),
            )
        )
    return results
