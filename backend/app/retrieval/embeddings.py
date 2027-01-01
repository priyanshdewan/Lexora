import hashlib
import math
import re
from typing import List

from langchain_core.embeddings import Embeddings

from app.config import Settings


class DeterministicHashEmbeddings(Embeddings):
    """
    Lightweight, zero-download deterministic token-hash embedding model
    for fast offline unit testing and CI. Preserves lexical overlap cosine similarity.
    """

    def __init__(self, dimension: int = 256) -> None:
        self.dimension = dimension

    def _embed(self, text: str) -> List[float]:
        vec = [0.0] * self.dimension
        tokens = re.findall(r"[a-z0-9]+", text.lower())
        if not tokens:
            return vec
        for tok in tokens:
            digest = hashlib.sha256(tok.encode("utf-8")).digest()
            idx = int.from_bytes(digest[:4], "little") % self.dimension
            sign = 1.0 if (digest[4] & 1) == 0 else -1.0
            vec[idx] += sign
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [v / norm for v in vec]

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        return [self._embed(t) for t in texts]

    def embed_query(self, text: str) -> List[float]:
        return self._embed(text)


class SentenceTransformerEmbeddings(Embeddings):
    """LangChain Embeddings wrapper for BAAI/bge-m3 and sentence-transformers models."""

    def __init__(self, model_name: str = "BAAI/bge-m3") -> None:
        from sentence_transformers import SentenceTransformer

        self.model = SentenceTransformer(model_name)

    def embed_documents(self, texts: List[str]) -> List[List[float]]:
        vectors = self.model.encode(texts, normalize_embeddings=True)
        return [v.tolist() for v in vectors]

    def embed_query(self, text: str) -> List[float]:
        vector = self.model.encode(text, normalize_embeddings=True)
        return vector.tolist()


def build_embeddings(settings: Settings) -> Embeddings:
    """Factory returning the configured LangChain Embeddings provider."""
    if settings.embedding_provider == "openai":
        from langchain_openai import OpenAIEmbeddings

        return OpenAIEmbeddings(
            model=settings.embedding_model or "text-embedding-3-large",
            api_key=settings.openai_api_key,
        )

    if settings.embedding_provider == "bge-m3":
        return SentenceTransformerEmbeddings(model_name=settings.embedding_model or "BAAI/bge-m3")

    return DeterministicHashEmbeddings()
