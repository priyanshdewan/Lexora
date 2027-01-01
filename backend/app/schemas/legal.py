from typing import Literal, Optional
from pydantic import BaseModel, Field


class LegalChunkMetadata(BaseModel):
    """Metadata preserved on every statutory chunk for citation and filtering."""

    document_id: str
    document_title: str
    category: str = "statute"
    tier: int = Field(default=1, ge=1, le=8)
    authority: str = "Designated Statutory Authority"
    jurisdiction: str = "National"
    publication_date: Optional[str] = None
    effective_date: Optional[str] = None

    section_number: str = "General"
    clause: Optional[str] = None
    page_number: int = Field(default=1, ge=1)
    section_title: str = ""
    chunk_index: int = Field(default=0, ge=0)
    has_table: bool = False

    fees: Optional[str] = None
    deadlines: Optional[str] = None
    portal: Optional[str] = None
    source_path: Optional[str] = None


class LegalChunk(BaseModel):
    """A single indexed statutory chunk with deterministic ID and metadata."""

    id: str
    text: str
    metadata: LegalChunkMetadata


class MetadataFilter(BaseModel):
    """Metadata filter criteria applied consistently across dense and BM25 retrieval."""

    document_id: Optional[str] = None
    category: Optional[str] = None
    jurisdiction: Optional[str] = None
    authority: Optional[str] = None
    max_tier: Optional[int] = Field(default=None, ge=1, le=8)
    tiers: Optional[list[int]] = None
    effective_after: Optional[str] = None


class RetrievedChunk(BaseModel):
    """A retrieved chunk paired with its similarity/ranking score and retrieval provenance."""

    chunk: LegalChunk
    score: float
    retrieval_source: Literal["dense", "bm25", "hybrid"] = "dense"
    dense_rank: Optional[int] = None
    bm25_rank: Optional[int] = None
    rerank_score: Optional[float] = None
