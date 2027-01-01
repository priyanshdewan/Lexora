import hashlib
import threading
from datetime import date
from pathlib import Path
from typing import List, Optional

from app.config import Settings, settings as default_settings
from app.ingestion.chunker import LegalStructureChunker
from app.ingestion.pdf_loader import LegalDocumentLoader
from app.ingestion.seed_corpus import build_seed_chunks, search_hints
from app.retrieval.bm25_index import BM25LegalIndex
from app.retrieval.embeddings import build_embeddings
from app.retrieval.evidence import about_section, evidence_score, on_topic, topic_matches
from app.retrieval.filters import matches_metadata_filter
from app.retrieval.hybrid import reciprocal_rank_fusion
from app.retrieval.qdrant_store import QdrantLegalStore
from app.retrieval.reranker import build_reranker
from app.schemas.legal import LegalChunk, MetadataFilter, RetrievedChunk, provision_key


class SaveError(RuntimeError):
    """The source could not be confirmed in storage after saving."""


class BasicRAGPipeline:
    """Ingestion (versioned) and retrieval (meaning search + word search, fused and reranked)."""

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
        self._write_lock = threading.RLock()

        existing_chunks = self.store.list_all_chunks()
        if existing_chunks:
            self.bm25.replace_chunks(existing_chunks)

    # ---- Saving sources -------------------------------------------------

    def save_version(self, chunks: List[LegalChunk]) -> int:
        """
        Saves one version of one document. Passages left over from an earlier save of the same version are
        removed. Other versions stay, and each one's period ends on the day the next one begins.
        """
        if not chunks:
            return 0
        doc_id, version = chunks[0].metadata.document_id, chunks[0].metadata.version
        if any((c.metadata.document_id, c.metadata.version) != (doc_id, version) for c in chunks):
            raise ValueError("save_version takes one version of one document at a time")
        with self._write_lock:
            new_ids = {c.id for c in chunks}
            starts = {}
            for c in chunks:
                starts.setdefault(c.metadata.section_number, set()).add(c.metadata.effective_from)
            all_starts = set().union(*starts.values())
            # A later save that begins on the same day is a correction, so it takes the place of the earlier one.
            stale = [
                c.id for c in self.bm25.all_chunks()
                if c.metadata.document_id == doc_id and c.id not in new_ids
                and (
                    c.metadata.version == version
                    or c.metadata.effective_from in starts.get(c.metadata.section_number, all_starts)
                )
            ]
            self.store.upsert_chunks(chunks)
            if len(set(self.store.existing_ids(list(new_ids)))) != len(new_ids):
                raise SaveError("The source was sent to storage but could not be read back.")
            self.store.delete_chunks(stale)
            self.bm25.remove_chunks(stale)
            self.bm25.add_chunks(chunks)
            self._close_replaced_versions(doc_id)
        return len(new_ids)

    def _close_replaced_versions(self, doc_id: str) -> None:
        """Ends each section's wording on the day a later version of the same section begins."""
        sections: dict = {}
        for c in self.bm25.all_chunks():
            if c.metadata.document_id == doc_id:
                sections.setdefault(c.metadata.section_number, []).append(c)
        changed: List[LegalChunk] = []
        for chunks in sections.values():
            starts = sorted({c.metadata.effective_from for c in chunks if c.metadata.effective_from})
            for c in chunks:
                begins = c.metadata.effective_from
                later = [d for d in starts if begins is None or d > begins]
                ends = min([d for d in (c.metadata.effective_to, *later[:1]) if d], default=None)
                if ends != c.metadata.effective_to:
                    changed.append(c.model_copy(update={"metadata": c.metadata.model_copy(update={"effective_to": ends})}))
        if changed:
            self.store.upsert_chunks(changed)
            self.bm25.add_chunks(changed)

    def remove_document(self, doc_id: str) -> int:
        with self._write_lock:
            ids = [c.id for c in self.bm25.all_chunks() if c.metadata.document_id == doc_id]
            self.store.delete_chunks(ids)
            self.bm25.remove_chunks(ids)
        return len(ids)

    def seed_initial_corpus(self) -> int:
        """Loads the official library, and clears out the earlier hand-written summaries of the same acts."""
        chunks = build_seed_chunks()
        with self._write_lock:
            official_ids = {c.metadata.document_id for c in chunks}
            outdated = [
                c.id for c in self.bm25.all_chunks()
                if c.metadata.document_id in official_ids and c.metadata.provenance != "official"
            ]
            self.store.delete_chunks(outdated)
            self.bm25.remove_chunks(outdated)
            for doc_id in sorted(official_ids):
                self.save_version([c for c in chunks if c.metadata.document_id == doc_id])
        return len(chunks)

    def seed_if_needed(self) -> int:
        stored = {c.id: c for c in self.bm25.all_chunks()}
        def same(new: LegalChunk) -> bool:
            old = stored.get(new.id)
            return bool(old) and old.text == new.text and old.metadata.search_terms == new.metadata.search_terms
        return 0 if all(same(c) for c in build_seed_chunks()) else self.seed_initial_corpus()

    def ingest_pdf(
        self,
        pdf_path: str | Path,
        document_id: str,
        document_title: str,
        effective_from: date,
        source_url: str,
        edition: str,
        tier: int = 1,
        authority: str = "Not stated",
        jurisdiction: str = "India",
        version: Optional[str] = None,
    ) -> List[LegalChunk]:
        """Indexes a PDF. The file's fingerprint is its version, so the same file never creates a second copy."""
        digest = hashlib.sha256(Path(pdf_path).read_bytes()).hexdigest()
        pages = self.loader.load_pdf(pdf_path)
        chunks = self.chunker.chunk_pages(
            pages=pages,
            base_metadata={
                "document_id": document_id, "document_title": document_title, "tier": tier, "authority": authority,
                "jurisdiction": jurisdiction, "source_path": Path(pdf_path).name, "provenance": "official",
                "version": version or digest[:12], "source_sha256": digest, "source_url": source_url,
                "edition": edition, "effective_from": effective_from,
            },
        )
        if not chunks:
            raise ValueError("No readable text was found in this PDF.")
        self.save_version(chunks)
        return chunks

    # ---- Searching ------------------------------------------------------

    def retrieve(
        self, query: str, top_k: int = 4, metadata_filter: Optional[MetadataFilter] = None
    ) -> List[RetrievedChunk]:
        """Meaning search only."""
        return self.store.dense_search(query=query, top_k=top_k, metadata_filter=metadata_filter)

    def retrieve_bm25(
        self, query: str, top_k: int = 4, metadata_filter: Optional[MetadataFilter] = None
    ) -> List[RetrievedChunk]:
        """Word search only."""
        return self.bm25.search(query=query, top_k=top_k, metadata_filter=metadata_filter)

    def retrieve_hybrid(
        self,
        query: str,
        top_k: int = 4,
        metadata_filter: Optional[MetadataFilter] = None,
        use_reranker: bool = True,
    ) -> List[RetrievedChunk]:
        """Both searches, filtered, fused and reranked. Each result also carries its evidence score."""
        pool_k = max(self.settings.candidate_pool_size, top_k * 2)
        fused = reciprocal_rank_fusion(
            dense_results=self.store.dense_search(query=query, top_k=pool_k, metadata_filter=metadata_filter),
            bm25_results=self.bm25.search(query=query, top_k=pool_k, metadata_filter=metadata_filter),
            k=self.settings.rrf_k,
            dense_weight=self.settings.dense_weight,
            bm25_weight=self.settings.bm25_weight,
        )
        ranked = self.reranker.rerank(query=query, candidates=fused, top_k=top_k) if use_reranker else fused[:top_k]
        return [r.model_copy(update={"evidence": evidence_score(query, r.chunk)}) for r in ranked]

    # ---- Choosing what an answer may use --------------------------------

    def usable_chunks(self, where: MetadataFilter) -> List[LegalChunk]:
        return [c for c in self.bm25.all_chunks() if matches_metadata_filter(c.metadata, where)]

    @staticmethod
    def applies(chunk: LegalChunk, where: MetadataFilter) -> bool:
        return matches_metadata_filter(chunk.metadata, where)

    def strong_matches(
        self, query: str, where: MetadataFilter, minimum: float, any_place: bool = False
    ) -> List[LegalChunk]:
        """Passages that fit the words of the question, best first, whatever their dates."""
        scored = []
        for c in self.bm25.all_chunks():
            wanted = where.model_copy(update={"state": c.metadata.jurisdiction}) if any_place else where
            if matches_metadata_filter(c.metadata, wanted) and topic_matches(query, c):
                scored.append((evidence_score(query, c), c))
        scored.sort(key=lambda s: -s[0])
        return [c for score, c in scored if score >= minimum]

    def _starting_section(self, query: str, chunk: LegalChunk, where: MetadataFilter) -> LegalChunk:
        """When a question only names an act's subject, every section fits equally: begin where the act's process begins."""
        if about_section(query, chunk):
            return chunk
        start = search_hints()["documents"].get(chunk.metadata.document_id, {}).get("start_here")
        return next(
            (
                c for c in self.usable_chunks(where)
                if c.metadata.document_id == chunk.metadata.document_id and c.metadata.section_number == start
            ),
            chunk,
        )

    def select_for_answer(self, query: str, found: List[RetrievedChunk], where: MetadataFilter) -> List[LegalChunk]:
        """
        The best passage, the sections that are read with it, and any other passage that matches the question
        in its own right. Passages that only came along to fill the list are dropped.
        """
        most = max(r.evidence for r in found)
        best = max(found, key=lambda r: (on_topic(query, r.chunk), r.evidence >= 0.5 * most, r.score))
        main = self._starting_section(query, best.chunk, where)
        used = [main]
        others = []
        for r in found:
            if r.chunk.id == main.id or r.evidence < max(4.0, 0.5 * best.evidence):
                continue
            if r.chunk.metadata.document_id == main.metadata.document_id:
                wanted = about_section(query, r.chunk)
            else:
                # One shared word ("company", "shop") does not bring in a second act; two do.
                wanted = len(topic_matches(query, r.chunk)) >= 2 or provision_key(r.chunk) == provision_key(main)
            if wanted:
                others.append(r.chunk)
        for c in [*others, *(r.chunk for r in self.read_together(main, where))]:
            if c.id not in {u.id for u in used}:
                used.append(c)
        return used

    def read_together(
        self, chunk: LegalChunk, metadata_filter: Optional[MetadataFilter] = None
    ) -> List[RetrievedChunk]:
        """Sections of the same act that belong with this one, such as its deadline. Same filters apply."""
        m = chunk.metadata
        wanted = search_hints()["read_together"].get(f"{m.document_id}:{m.section_number}", [])
        found = [
            c for c in self.bm25.all_chunks()
            if c.metadata.document_id == m.document_id and c.metadata.section_number in wanted
            and c.metadata.provenance == m.provenance and matches_metadata_filter(c.metadata, metadata_filter)
        ]
        found.sort(key=lambda c: wanted.index(c.metadata.section_number))
        return [RetrievedChunk(chunk=c, score=0.0, retrieval_source="cross-reference") for c in found]
