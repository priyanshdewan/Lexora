import re
import threading
from typing import Dict, Iterable, List, Optional, Tuple

from rank_bm25 import BM25Okapi

from app.retrieval.evidence import COMMON_WORDS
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
        self._lock = threading.Lock()
        # Chunks, their order and the index change together, so a search never sees half of an update.
        self._state: Tuple[Dict[str, LegalChunk], List[str], Optional[BM25Okapi]] = ({}, [], None)

    def replace_chunks(self, chunks: List[LegalChunk]) -> None:
        with self._lock:
            self._build({c.id: c for c in chunks})

    def add_chunks(self, chunks: List[LegalChunk]) -> None:
        with self._lock:
            self._build({**self._state[0], **{c.id: c for c in chunks}})

    def remove_chunks(self, ids: Iterable[str]) -> None:
        gone = set(ids)
        if gone:
            with self._lock:
                self._build({cid: c for cid, c in self._state[0].items() if cid not in gone})

    def all_chunks(self) -> List[LegalChunk]:
        return list(self._state[0].values())

    def _build(self, chunks: Dict[str, LegalChunk]) -> None:
        ids = list(chunks)
        index = BM25Okapi([tokenize_legal_text(chunks[i].search_text) for i in ids]) if ids else None
        self._state = (chunks, ids, index)

    def count(self) -> int:
        return len(self._state[1])

    def search(
        self,
        query: str,
        top_k: int = 8,
        metadata_filter: Optional[MetadataFilter] = None,
    ) -> List[RetrievedChunk]:
        chunks, ordered_ids, index = self._state
        if not index or not query.strip():
            return []

        q_tokens = [t for t in tokenize_legal_text(query) if t not in COMMON_WORDS]
        if not q_tokens:
            return []

        scores = index.get_scores(q_tokens)
        ranked = sorted(
            zip(ordered_ids, scores),
            key=lambda item: item[1],
            reverse=True,
        )

        results: List[RetrievedChunk] = []
        for cid, score in ranked:
            if score <= 0:
                continue
            chunk = chunks[cid]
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
