from pathlib import Path
from typing import List, Optional

from app.config import Settings, settings as default_settings
from app.ingestion.chunker import LegalStructureChunker
from app.ingestion.pdf_loader import LegalDocumentLoader
from app.ingestion.seed_corpus import build_seed_chunks
from app.retrieval.bm25_index import BM25LegalIndex
from app.retrieval.embeddings import build_embeddings
from app.retrieval.hybrid import reciprocal_rank_fusion
from app.retrieval.qdrant_store import QdrantLegalStore
from app.retrieval.reranker import build_reranker
from app.schemas.legal import LegalChunk, MetadataFilter, RetrievedChunk


class BasicRAGPipeline:
    """
    Phase 1 & 2 Legal RAG Pipeline:
      - PDF/Seed ingestion -> Structure/Table-aware Chunking -> Qdrant + BM25 indexing
      - Retrieval modes: dense-only, BM25-only, or Hybrid (BM25 + Dense + RRF + Reranker)
    """

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or default_settings
        self.loader = LegalDocumentLoader(
            use_docling=self.settings.enable_docling,
            ocr_if_empty=self.settings.enable_ocr_fallback,
        )
        self.chunker = LegalStructureChunker(
            chunk_size=self.settings.chunk_size,
            chunk_overlap=self.settings.chunk_overlap,
        )
        self.embeddings = build_embeddings(self.settings)
        self.store = QdrantLegalStore(self.settings, self.embeddings)
        self.bm25 = BM25LegalIndex()
        self.reranker = build_reranker(self.settings)

        # Hydrate BM25 index from persisted Qdrant chunks on startup
        existing_chunks = self.store.list_all_chunks()
        if existing_chunks:
            self.bm25.replace_chunks(existing_chunks)

    def seed_initial_corpus(self) -> int:
        chunks = build_seed_chunks()
        count = self.store.upsert_chunks(chunks)
        self.bm25.add_chunks(chunks)
        return count

    def ingest_pdf(
        self,
        pdf_path: str | Path,
        document_id: str,
        document_title: str,
        tier: int = 1,
        authority: str = "Designated Statutory Authority",
        jurisdiction: str = "National",
    ) -> List[LegalChunk]:
        pages = self.loader.load_pdf(pdf_path)
        chunks = self.chunker.chunk_pages(
            pages=pages,
            base_metadata={
                "document_id": document_id,
                "document_title": document_title,
                "tier": tier,
                "authority": authority,
                "jurisdiction": jurisdiction,
                "source_path": str(pdf_path),
            },
        )
        self.store.upsert_chunks(chunks)
        self.bm25.add_chunks(chunks)
        return chunks

    def retrieve(
        self,
        query: str,
        top_k: int = 4,
        metadata_filter: Optional[MetadataFilter] = None,
    ) -> List[RetrievedChunk]:
        """Dense-only retrieval (Phase 1 compatible)."""
        return self.store.dense_search(
            query=query,
            top_k=top_k,
            metadata_filter=metadata_filter,
        )

    def retrieve_bm25(
        self,
        query: str,
        top_k: int = 4,
        metadata_filter: Optional[MetadataFilter] = None,
    ) -> List[RetrievedChunk]:
        """BM25 lexical-only retrieval."""
        return self.bm25.search(
            query=query,
            top_k=top_k,
            metadata_filter=metadata_filter,
        )

    def retrieve_hybrid(
        self,
        query: str,
        top_k: int = 4,
        metadata_filter: Optional[MetadataFilter] = None,
        use_reranker: bool = True,
    ) -> List[RetrievedChunk]:
        """Hybrid retrieval: Dense + BM25 -> Metadata Filter -> RRF -> Reranker."""
        pool_k = max(self.settings.candidate_pool_size, top_k * 2)
        dense_hits = self.store.dense_search(
            query=query,
            top_k=pool_k,
            metadata_filter=metadata_filter,
        )
        bm25_hits = self.bm25.search(
            query=query,
            top_k=pool_k,
            metadata_filter=metadata_filter,
        )

        fused = reciprocal_rank_fusion(
            dense_results=dense_hits,
            bm25_results=bm25_hits,
            k=self.settings.rrf_k,
            dense_weight=self.settings.dense_weight,
            bm25_weight=self.settings.bm25_weight,
        )

        if use_reranker:
            return self.reranker.rerank(query=query, candidates=fused, top_k=top_k)
        return fused[:top_k]
