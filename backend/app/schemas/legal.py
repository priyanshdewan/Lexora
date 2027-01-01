import re
from datetime import date
from typing import List, Literal, Optional, Tuple

from pydantic import BaseModel, Field, model_validator

Provenance = Literal["official", "user_supplied", "unknown"]


class LegalChunkMetadata(BaseModel):
    """Everything needed to trace a passage back to its source, and to decide whether it applies."""

    document_id: str
    document_title: str
    category: str = "statute"
    tier: int = Field(default=1, ge=1, le=8)
    authority: str = "Not stated"
    jurisdiction: str = "India"
    publication_date: Optional[date] = None

    # Where the text came from
    provenance: Provenance = "unknown"
    version: str = "1"
    edition: Optional[str] = None
    source_url: Optional[str] = None
    source_sha256: Optional[str] = None
    source_path: Optional[str] = None
    extraction_quality: float = Field(default=1.0, ge=0, le=1)

    # When this wording is in force. effective_to is the first day it no longer is.
    effective_from: Optional[date] = None
    effective_to: Optional[date] = None
    effective_basis: Optional[str] = None

    section_number: str = "General"
    clause: Optional[str] = None
    section_title: str = ""
    page_number: int = Field(default=1, ge=1)
    # (offset in the text, printed page) for every page the passage touches
    page_map: List[Tuple[int, int]] = Field(default_factory=list)
    chunk_index: int = Field(default=0, ge=0)
    has_table: bool = False

    # Everyday words that help the search. Never shown, and never used as evidence.
    search_terms: str = ""

    @model_validator(mode="after")
    def _dates_in_order(self):
        if self.effective_from and self.effective_to and self.effective_to <= self.effective_from:
            raise ValueError("effective_to must be later than effective_from")
        return self

    def page_at(self, offset: int) -> int:
        page = self.page_number
        for start, number in self.page_map:
            if start <= offset:
                page = number
        return page

    def in_force_on(self, day: date) -> bool:
        return not (
            (self.effective_from and day < self.effective_from) or (self.effective_to and day >= self.effective_to)
        )


class LegalChunk(BaseModel):
    """One indexed passage. `text` is exactly what the source says."""

    id: str
    text: str
    metadata: LegalChunkMetadata

    @property
    def label(self) -> str:
        m = self.metadata
        return f"{m.document_title}, {m.section_number}"

    @property
    def search_text(self) -> str:
        m = self.metadata
        return f"{m.document_title} {m.section_number} {m.section_title} {m.search_terms} {self.text}"


def provision_key(chunk: LegalChunk) -> Tuple[str, str]:
    """The same provision has the same key in every source that holds it."""
    title = re.sub(r"[^a-z0-9 ]", "", chunk.metadata.document_title.lower()).removeprefix("the ").strip()
    section = re.sub(r"^(?:section|sec\.?|s\.)\s*", "", chunk.metadata.section_number.lower()).strip()
    return title, section


class MetadataFilter(BaseModel):
    """Criteria applied in the same way to meaning search and to word search."""

    document_id: Optional[str] = None
    category: Optional[str] = None
    authority: Optional[str] = None
    max_tier: Optional[int] = Field(default=None, ge=1, le=8)
    tiers: Optional[List[int]] = None
    # The date the events happened: only wording in force on that day is used.
    as_of: Optional[date] = None
    # The user's state. Law for all of India always applies; another state's law never does.
    state: Optional[str] = None


class RetrievedChunk(BaseModel):
    """A passage with its ranking score, and with the separate score for how well it covers the question."""

    chunk: LegalChunk
    score: float
    retrieval_source: Literal["dense", "bm25", "hybrid", "cross-reference"] = "dense"
    dense_rank: Optional[int] = None
    bm25_rank: Optional[int] = None
    rerank_score: Optional[float] = None
    evidence: float = 0.0
