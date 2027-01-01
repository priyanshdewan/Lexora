from typing import List, Optional
from pydantic import BaseModel, Field

from app.schemas.legal import MetadataFilter


class ProcedureStep(BaseModel):
    stepNumber: int
    action: str
    whatYouNeedToDo: str
    whyRequired: str
    documentsRequired: str
    whereToSubmit: str
    fees: str
    expectedNextStep: str
    deadline: str
    source: str


class ChecklistItem(BaseModel):
    name: str
    requiredType: str
    why: str
    submitTo: str


class ActionPlan(BaseModel):
    today: List[str] = Field(default_factory=list)
    afterSubmission: List[str] = Field(default_factory=list)
    beforeDeadline: List[str] = Field(default_factory=list)


class MissingInfoItem(BaseModel):
    item: str
    whyItMatters: str


class ConflictItem(BaseModel):
    issue: str
    sourceA: str
    sourceB: str
    recommendation: str


class SourceCitation(BaseModel):
    documentId: str
    documentTitle: str
    tier: int
    authority: str
    jurisdiction: str
    sectionNumber: str
    clause: Optional[str] = None
    pageNumber: int
    content: str
    fees: Optional[str] = None
    deadlines: Optional[str] = None
    portal: Optional[str] = None
    score: float = 0.0
    retrievalSource: str = "hybrid"


class SafetyClassification(BaseModel):
    documentBased: str
    generalGuidance: str
    professionalLegalAdvice: str


class VerificationReport(BaseModel):
    verifiedCitations: List[str] = Field(default_factory=list)
    unverifiedCitations: List[str] = Field(default_factory=list)
    abstentionTriggered: bool = False
    abstentionReason: Optional[str] = None
    evidenceScore: float = 0.0
    evidenceCoverage: float = 0.0


class LegalDossierResponse(BaseModel):
    """Structured 10-step dossier schema matching Lexora's React DossierPane contract."""

    isInsufficient: bool = False
    understanding: str = ""
    applicableProcess: str = ""
    procedureSteps: List[ProcedureStep] = Field(default_factory=list)
    documentChecklist: List[ChecklistItem] = Field(default_factory=list)
    authoritiesPortals: str = ""
    feesAndDeadlines: str = ""
    actionPlan: ActionPlan = Field(default_factory=ActionPlan)
    missingInfo: List[MissingInfoItem] = Field(default_factory=list)
    risks: List[str] = Field(default_factory=list)
    conflicts: List[ConflictItem] = Field(default_factory=list)
    sources: List[SourceCitation] = Field(default_factory=list)
    safetyClassification: SafetyClassification = Field(
        default_factory=lambda: SafetyClassification(
            documentBased="Grounded directly in retrieved primary statutory chunks.",
            generalGuidance="Procedural sequence synthesized from indexed timelines and portals.",
            professionalLegalAdvice="Verify facts, local amendments, and deadlines with qualified counsel.",
        )
    )
    verification: VerificationReport = Field(default_factory=VerificationReport)


class QueryRequest(BaseModel):
    query: str = Field(..., min_length=3)
    top_k: int = Field(default=4, ge=1, le=10)
    metadata_filter: Optional[MetadataFilter] = None
    use_reranker: bool = True


class CustomDocumentSection(BaseModel):
    sectionNumber: str
    clause: Optional[str] = "General"
    pageNumber: int = Field(default=1, ge=1)
    title: str = ""
    content: str
    fees: Optional[str] = "As prescribed by applicable rules."
    deadlines: Optional[str] = "Within statutory limitation period."
    portal: Optional[str] = "Designated filing office or portal."


class CustomDocumentRequest(BaseModel):
    id: Optional[str] = None
    title: str
    category: str = "statute"
    tier: int = Field(default=1, ge=1, le=8)
    authority: str = "Designated Statutory Authority"
    jurisdiction: str = "National"
    publicationDate: Optional[str] = None
    effectiveDate: Optional[str] = None
    sections: List[CustomDocumentSection]
