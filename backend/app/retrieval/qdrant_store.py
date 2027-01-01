from typing import Iterable, List, Optional

from langchain_core.embeddings import Embeddings
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, PointIdsList, PointStruct, VectorParams

from app.config import Settings
from app.retrieval.filters import matches_metadata_filter
from app.schemas.legal import LegalChunk, LegalChunkMetadata, MetadataFilter, RetrievedChunk


class QdrantLegalStore:
    """Qdrant vector store for LegalChunk passages."""

    def __init__(self, settings: Settings, embeddings: Embeddings) -> None:
        self.settings = settings
        self.embeddings = embeddings
        self.collection_name = settings.qdrant_collection

        if settings.qdrant_mode == "memory":
            self.client = QdrantClient(location=":memory:")
        elif settings.qdrant_mode == "local":
            self.client = QdrantClient(path=settings.qdrant_path)
        else:
            self.client = QdrantClient(url=settings.qdrant_url, api_key=settings.qdrant_api_key)

    def _exists(self) -> bool:
        return self.collection_name in [c.name for c in self.client.get_collections().collections]

    def upsert_chunks(self, chunks: List[LegalChunk]) -> int:
        if not chunks:
            return 0
        vectors = self.embeddings.embed_documents([c.search_text for c in chunks])
        if not self._exists():
            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=VectorParams(size=len(vectors[0]), distance=Distance.COSINE),
            )
        self.client.upsert(
            collection_name=self.collection_name,
            points=[
                PointStruct(id=c.id, vector=v, payload={"text": c.text, **c.metadata.model_dump(mode="json")})
                for c, v in zip(chunks, vectors)
            ],
            wait=True,
        )
        return len(chunks)

    def delete_chunks(self, ids: Iterable[str]) -> None:
        ids = list(ids)
        if ids and self._exists():
            self.client.delete(
                collection_name=self.collection_name, points_selector=PointIdsList(points=ids), wait=True
            )

    def existing_ids(self, ids: List[str]) -> List[str]:
        """Reads passages back by id, to confirm that a save really happened."""
        if not ids or not self._exists():
            return []
        return [str(p.id) for p in self.client.retrieve(self.collection_name, ids=ids, with_payload=False)]

    @staticmethod
    def _to_chunk(point) -> LegalChunk:
        payload = dict(point.payload or {})
        text = payload.pop("text", "")
        return LegalChunk(id=str(point.id), text=text, metadata=LegalChunkMetadata(**payload))

    def list_all_chunks(self) -> List[LegalChunk]:
        if not self._exists():
            return []
        chunks: List[LegalChunk] = []
        offset = None
        while True:
            points, offset = self.client.scroll(
                collection_name=self.collection_name, limit=100, offset=offset, with_payload=True, with_vectors=False
            )
            chunks.extend(self._to_chunk(p) for p in points)
            if offset is None:
                return chunks

    def dense_search(
        self, query: str, top_k: int = 4, metadata_filter: Optional[MetadataFilter] = None
    ) -> List[RetrievedChunk]:
        """Nearest passages that pass the filter. Reads further down the list until it has enough."""
        if not self._exists():
            return []
        vector = self.embeddings.embed_query(query)
        results: List[RetrievedChunk] = []
        offset, page = 0, max(top_k * 3, 24)
        while len(results) < top_k:
            points = self.client.query_points(
                collection_name=self.collection_name, query=vector, limit=page, offset=offset, with_payload=True
            ).points
            for point in points:
                chunk = self._to_chunk(point)
                if matches_metadata_filter(chunk.metadata, metadata_filter):
                    results.append(
                        RetrievedChunk(
                            chunk=chunk, score=float(point.score), retrieval_source="dense", dense_rank=len(results) + 1
                        )
                    )
            if len(points) < page:
                break
            offset += page
        return results[:top_k]

    def count(self) -> int:
        return self.client.count(collection_name=self.collection_name).count if self._exists() else 0
