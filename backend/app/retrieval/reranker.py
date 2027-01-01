import re
from abc import ABC, abstractmethod
from typing import List

from app.config import Settings
from app.retrieval.bm25_index import tokenize_legal_text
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
      - Fused RRF baseline score
      - Exact statutory citation boost (Section/Rule/Form matches)
      - Query token coverage
      - Authority tier precedence (Tier 1 > Tier 2 > ... > Tier 6)
    """

    def rerank(
        self,
        query: str,
        candidates: List[RetrievedChunk],
        top_k: int = 4,
    ) -> List[RetrievedChunk]:
        if not candidates:
            return []

        q_lower = query.lower()
        q_tokens = set(tokenize_legal_text(query))
        q_refs = {m.group(0).lower() for m in SECTION_REF_RE.finditer(q_lower)}
        max_rrf = max(c.score for c in candidates) or 1.0

        rescored: List[RetrievedChunk] = []
        for item in candidates:
            meta = item.chunk.metadata
            haystack = (
                f"{meta.document_title} {meta.section_number} {meta.clause or ''} "
                f"{meta.section_title} {item.chunk.text}"
            ).lower()
            doc_tokens = set(tokenize_legal_text(haystack))

            norm_rrf = item.score / max_rrf
            coverage = len(q_tokens & doc_tokens) / max(len(q_tokens), 1)
            citation_bonus = 0.0
            for ref in q_refs:
                if ref in haystack:
                    citation_bonus += 0.35

            tier_bonus = max(0.0, (7 - meta.tier) / 6.0) * 0.08
            final_score = (0.45 * norm_rrf) + (0.35 * coverage) + citation_bonus + tier_bonus

            rescored.append(
                item.model_copy(
                    update={
                        "score": float(round(final_score, 6)),
                        "rerank_score": float(round(final_score, 6)),
                    }
                )
            )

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
        if settings.cohere_api_key:
            return CohereReranker(
                api_key=settings.cohere_api_key,
                model=settings.cohere_rerank_model,
            )
        return LegalLexicalTierReranker()

    if settings.reranker_provider == "cross-encoder":
        return CrossEncoderReranker(model_name=settings.reranker_model)

    if settings.reranker_provider == "none":
        return NoOpReranker()

    return LegalLexicalTierReranker()
