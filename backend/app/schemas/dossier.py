from datetime import date
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

ClaimField = Literal["deadline", "fee", "filing", "document", "consequence", "rule"]


class Claim(BaseModel):
    """One statement in an answer, tied to the exact words that support it."""

    field: ClaimField
    text: str
    quote: str
    # The opening words a lettered item hangs from, e.g. "nothing in this section shall apply unless—"
    context: Optional[str] = None
    chunkId: str
    documentTitle: str
    sectionNumber: str
    pageNumber: int
    start: int
    end: int
    provenance: str


class MissingInfoItem(BaseModel):
    item: str
    whyItMatters: str


class ConflictItem(BaseModel):
    issue: str
    sourceA: str
    quoteA: str
    sourceB: str
    quoteB: str
    note: str


class SourceCitation(BaseModel):
    chunkId: str
    documentId: str
    documentTitle: str
    tier: int
    authority: str
    jurisdiction: str
    sectionNumber: str
    clause: Optional[str] = None
    sectionTitle: str = ""
    pageNumber: int
    content: str
    provenance: str
    version: str
    edition: Optional[str] = None
    sourceUrl: Optional[str] = None
    sourceSha256: Optional[str] = None
    effectiveFrom: Optional[date] = None
    effectiveTo: Optional[date] = None
    effectiveBasis: Optional[str] = None
    retrievalSource: str = "hybrid"


class RejectedClaim(BaseModel):
    text: str
    reason: str


class VerificationReport(BaseModel):
    checkedClaims: int = 0
    supportedClaims: int = 0
    rejectedClaims: List[RejectedClaim] = Field(default_factory=list)
    abstentionTriggered: bool = False
    abstentionReason: Optional[str] = None
    evidenceScore: float = 0.0
    evidenceMinimum: float = 0.0
    calibrated: bool = False


class LegalDossierResponse(BaseModel):
    """What the indexed law says about a question, quote by quote. A topic with no claim is "not stated"."""

    isInsufficient: bool = False
    understanding: str = ""
    matchedProvision: str = ""
    asOf: date
    state: Optional[str] = None
    claims: List[Claim] = Field(default_factory=list)
    missingInfo: List[MissingInfoItem] = Field(default_factory=list)
    conflicts: List[ConflictItem] = Field(default_factory=list)
    notes: List[str] = Field(default_factory=list)
    sources: List[SourceCitation] = Field(default_factory=list)
    writtenBy: Literal["quotes", "language model"] = "quotes"
    verification: VerificationReport = Field(default_factory=VerificationReport)


class QueryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    query: str = Field(..., min_length=3, max_length=4000)
    top_k: int = Field(default=4, ge=1, le=10)
    event_date: Optional[date] = None
    state: Optional[str] = Field(default=None, max_length=60)
    document_id: Optional[str] = None
    max_tier: Optional[int] = Field(default=None, ge=1, le=8)
    use_reranker: bool = True

    @field_validator("state")
    @classmethod
    def _blank_is_none(cls, value):
        return value.strip() or None if value else None


class CustomDocumentSection(BaseModel):
    # Unknown fields are refused, so a typed fee or deadline can never sit beside the text without being in it.
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    sectionNumber: str = Field(..., min_length=1, max_length=80)
    clause: Optional[str] = None
    pageNumber: int = Field(default=1, ge=1)
    title: str = ""
    content: str = Field(..., min_length=20, max_length=60_000)


class CustomDocumentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    id: Optional[str] = Field(default=None, pattern=r"^doc-custom-[a-z0-9\-]{1,60}$")
    title: str = Field(..., min_length=3, max_length=200)
    category: str = "statute"
    tier: int = Field(default=8, ge=1, le=8)
    authority: str = Field(..., min_length=2, max_length=200)
    jurisdiction: str = Field(default="India", min_length=2, max_length=60)
    edition: Optional[str] = None
    sourceUrl: Optional[str] = Field(default=None, pattern=r"^https?://\S+$")
    publicationDate: Optional[date] = None
    effectiveFrom: Optional[date] = None
    effectiveTo: Optional[date] = None
    sections: List[CustomDocumentSection] = Field(..., min_length=1, max_length=200)
