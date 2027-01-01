from typing import List, Optional

from langchain_core.embeddings import Embeddings
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, PointStruct, VectorParams

from app.config import Settings
from app.retrieval.filters import build_qdrant_filter, matches_metadata_filter
from app.schemas.legal import LegalChunk, LegalChunkMetadata, MetadataFilter, RetrievedChunk


class QdrantLegalStore:
    """Qdrant vector store for statutory LegalChunk indexing and filtered dense search."""

    def __init__(self, settings: Settings, embeddings: Embeddings) -> None:
        self.settings = settings
        self.embeddings = embeddings
        self.collection_name = settings.qdrant_collection

        if settings.qdrant_mode == "memory":
            self.client = QdrantClient(location=":memory:")
        elif settings.qdrant_mode == "local":
            self.client = QdrantClient(path=settings.qdrant_path)
        else:
            self.client = QdrantClient(
                url=settings.qdrant_url,
                api_key=settings.qdrant_api_key,
            )

        self._vector_size: Optional[int] = None

    def ensure_collection(self, vector_size: int) -> None:
        existing = [c.name for c in self.client.get_collections().collections]
        if self.collection_name not in existing:
            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE),
            )
        self._vector_size = vector_size

    def upsert_chunks(self, chunks: List[LegalChunk]) -> int:
        if not chunks:
            return 0

        vectors = self.embeddings.embed_documents([c.text for c in chunks])
        self.ensure_collection(len(vectors[0]))

        points = [
            PointStruct(
                id=chunk.id,
                vector=vector,
                payload={
                    "text": chunk.text,
                    **chunk.metadata.model_dump(),
                },
            )
            for chunk, vector in zip(chunks, vectors)
        ]

        self.client.upsert(collection_name=self.collection_name, points=points)
        return len(points)

    def list_all_chunks(self) -> List[LegalChunk]:
        existing = [c.name for c in self.client.get_collections().collections]
        if self.collection_name not in existing:
            return []

        chunks: List[LegalChunk] = []
        offset = None
        while True:
            points, next_offset = self.client.scroll(
                collection_name=self.collection_name,
                limit=100,
                offset=offset,
                with_payload=True,
                with_vectors=False,
            )
            for point in points:
                payload = dict(point.payload or {})
                text = payload.pop("text", "")
                meta = LegalChunkMetadata(**payload)
                chunks.append(LegalChunk(id=str(point.id), text=text, metadata=meta))
            if next_offset is None:
                break
            offset = next_offset
        return chunks

    def dense_search(
        self,
        query: str,
        top_k: int = 4,
        metadata_filter: Optional[MetadataFilter] = None,
    ) -> List[RetrievedChunk]:
        existing = [c.name for c in self.client.get_collections().collections]
        if self.collection_name not in existing:
            return []

        query_vector = self.embeddings.embed_query(query)
        qdrant_filter = build_qdrant_filter(metadata_filter)

        # Over-fetch slightly when substring/date post-filters are active
        needs_post_filter = metadata_filter is not None and any(
            [
                metadata_filter.jurisdiction,
                metadata_filter.authority,
                metadata_filter.effective_after,
            ]
        )
        fetch_limit = max(top_k * 3, 12) if needs_post_filter else top_k

        response = self.client.query_points(
            collection_name=self.collection_name,
            query=query_vector,
            query_filter=qdrant_filter,
            limit=fetch_limit,
            with_payload=True,
        )

        results: List[RetrievedChunk] = []
        for point in response.points:
            payload = dict(point.payload or {})
            text = payload.pop("text", "")
            meta = LegalChunkMetadata(**payload)
            if not matches_metadata_filter(meta, metadata_filter):
                continue
            chunk = LegalChunk(id=str(point.id), text=text, metadata=meta)
            results.append(
                RetrievedChunk(
                    chunk=chunk,
                    score=float(point.score),
                    retrieval_source="dense",
                    dense_rank=len(results) + 1,
                )
            )
            if len(results) >= top_k:
                break
        return results

    def count(self) -> int:
        existing = [c.name for c in self.client.get_collections().collections]
        if self.collection_name not in existing:
            return 0
        return self.client.count(collection_name=self.collection_name).count
