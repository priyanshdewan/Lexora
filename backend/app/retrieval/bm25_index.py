import re
from typing import Dict, List, Optional

from rank_bm25 import BM25Okapi

from app.retrieval.filters import matches_metadata_filter
from app.schemas.legal import LegalChunk, MetadataFilter, RetrievedChunk

# Preserve hyphenated statutory form/rule codes like tm-o, inc-20a, 10a, 138
LEGAL_TOKEN_RE = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def tokenize_legal_text(text: str) -> List[str]:
    """Tokenizes legal text while preserving section numbers and hyphenated form codes."""
    raw = LEGAL_TOKEN_RE.findall(text.lower())
    tokens: List[str] = []
    for tok in raw:
        tokens.append(tok)
        if "-" in tok:
            # Also emit split parts so "tm-o" matches both "tm-o" and "tm"/"o"
            tokens.extend(part for part in tok.split("-") if part)
    return tokens


class BM25LegalIndex:
    """In-memory BM25Okapi lexical retriever synchronized with Qdrant chunks."""

    def __init__(self) -> None:
        self._chunks: Dict[str, LegalChunk] = {}
        self._ordered_ids: List[str] = []
        self._bm25: Optional[BM25Okapi] = None

    def replace_chunks(self, chunks: List[LegalChunk]) -> None:
        self._chunks = {c.id: c for c in chunks}
        self._rebuild()

    def add_chunks(self, chunks: List[LegalChunk]) -> None:
        if not chunks:
            return
        for c in chunks:
            self._chunks[c.id] = c
        self._rebuild()

    def _rebuild(self) -> None:
        self._ordered_ids = list(self._chunks.keys())
        if not self._ordered_ids:
            self._bm25 = None
            return
        corpus_tokens = [
            tokenize_legal_text(
                f"{self._chunks[cid].metadata.document_title} "
                f"{self._chunks[cid].metadata.section_number} "
                f"{self._chunks[cid].metadata.section_title} "
                f"{self._chunks[cid].text}"
            )
            for cid in self._ordered_ids
        ]
        self._bm25 = BM25Okapi(corpus_tokens)

    def count(self) -> int:
        return len(self._ordered_ids)

    def search(
        self,
        query: str,
        top_k: int = 8,
        metadata_filter: Optional[MetadataFilter] = None,
    ) -> List[RetrievedChunk]:
        if not self._bm25 or not query.strip():
            return []

        q_tokens = tokenize_legal_text(query)
        if not q_tokens:
            return []

        scores = self._bm25.get_scores(q_tokens)
        ranked = sorted(
            zip(self._ordered_ids, scores),
            key=lambda item: item[1],
            reverse=True,
        )

        results: List[RetrievedChunk] = []
        for rank, (cid, score) in enumerate(ranked, start=1):
            if score <= 0:
                continue
            chunk = self._chunks[cid]
            if not matches_metadata_filter(chunk.metadata, metadata_filter):
                continue
            results.append(
                RetrievedChunk(
                    chunk=chunk,
                    score=float(score),
                    retrieval_source="bm25",
                    bm25_rank=len(results) + 1,
                )
            )
            if len(results) >= top_k:
                break

        return results
