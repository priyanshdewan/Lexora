import re
from abc import ABC, abstractmethod
from typing import List

from app.config import Settings
from app.retrieval.evidence import evidence_score
from app.schemas.legal import RetrievedChunk

SECTION_REF_RE = re.compile(
    r"\b(?:section|article|rule|form)\s+([a-z0-9\-]+)\b",
    re.IGNORECASE,
)


class BaseReranker(ABC):
    """Interface for statutory retrieval rerankers."""

    @abstractmethod
    def rerank(
        self,
        query: str,
        candidates: List[RetrievedChunk],
        top_k: int = 4,
    ) -> List[RetrievedChunk]:
        raise NotImplementedError


class NoOpReranker(BaseReranker):
    def rerank(
        self,
        query: str,
        candidates: List[RetrievedChunk],
        top_k: int = 4,
    ) -> List[RetrievedChunk]:
        return candidates[:top_k]


class LegalLexicalTierReranker(BaseReranker):
    """
    Deterministic offline reranker combining:
      - the fused RRF position
      - how well the passage covers the question (see evidence.py)
      - an exact match on a section, rule or form the user named
      - the tier of the source, counted only when its text came from an official publisher
    """

    def rerank(
        self,
        query: str,
        candidates: List[RetrievedChunk],
        top_k: int = 4,
    ) -> List[RetrievedChunk]:
        if not candidates:
            return []

        named = {m.group(0).lower() for m in SECTION_REF_RE.finditer(query)}
        best_rrf = max(c.score for c in candidates) or 1.0
        coverage = {c.chunk.id: evidence_score(query, c.chunk) for c in candidates}
        best_coverage = max(coverage.values()) or 1.0

        rescored: List[RetrievedChunk] = []
        for item in candidates:
            meta = item.chunk.metadata
            heading = f"{meta.document_title} {meta.section_number} {meta.section_title}".lower()
            exact = 0.35 * sum(1 for ref in named if re.search(rf"\b{re.escape(ref)}\b", heading))
            tier = max(0.0, (7 - meta.tier) / 6.0) * 0.08 if meta.provenance == "official" else 0.0
            score = round(
                0.25 * item.score / best_rrf + 0.55 * coverage[item.chunk.id] / best_coverage + exact + tier, 6
            )
            rescored.append(item.model_copy(update={"score": score, "rerank_score": score}))

        rescored.sort(key=lambda r: r.score, reverse=True)
        return rescored[:top_k]


class CohereReranker(BaseReranker):
    """Cohere Rerank API adapter (requires COHERE_API_KEY)."""

    def __init__(self, api_key: str, model: str = "rerank-v3.5") -> None:
        import cohere

        self.client = cohere.ClientV2(api_key=api_key)
        self.model = model

    def rerank(
        self,
        query: str,
        candidates: List[RetrievedChunk],
        top_k: int = 4,
    ) -> List[RetrievedChunk]:
        if not candidates:
            return []
        docs = [c.chunk.text for c in candidates]
        response = self.client.rerank(
            model=self.model,
            query=query,
            documents=docs,
            top_n=min(top_k, len(candidates)),
        )
        results: List[RetrievedChunk] = []
        for item in response.results:
            base = candidates[item.index]
            results.append(
                base.model_copy(
                    update={
                        "score": float(item.relevance_score),
                        "rerank_score": float(item.relevance_score),
                    }
                )
            )
        return results


class CrossEncoderReranker(BaseReranker):
    """Open-source local Cross-Encoder reranker via sentence-transformers."""

    def __init__(self, model_name: str = "BAAI/bge-reranker-base") -> None:
        from sentence_transformers import CrossEncoder

        self.model = CrossEncoder(model_name)

    def rerank(
        self,
        query: str,
        candidates: List[RetrievedChunk],
        top_k: int = 4,
    ) -> List[RetrievedChunk]:
        if not candidates:
            return []
        pairs = [(query, c.chunk.text) for c in candidates]
        scores = self.model.predict(pairs)
        rescored = [
            item.model_copy(update={"score": float(s), "rerank_score": float(s)})
            for item, s in zip(candidates, scores)
        ]
        rescored.sort(key=lambda r: r.score, reverse=True)
        return rescored[:top_k]


def build_reranker(settings: Settings) -> BaseReranker:
    if settings.reranker_provider == "cohere":
        if not settings.cohere_api_key:
            raise ValueError("RERANKER_PROVIDER=cohere needs COHERE_API_KEY")
        return CohereReranker(api_key=settings.cohere_api_key, model=settings.cohere_rerank_model)

    if settings.reranker_provider == "cross-encoder":
        return CrossEncoderReranker(model_name=settings.reranker_model)

    if settings.reranker_provider == "none":
        return NoOpReranker()

    return LegalLexicalTierReranker()
