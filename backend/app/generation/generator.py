from typing import List, Optional

from app.config import Settings
from app.generation.verifier import (
    ABSTENTION_MESSAGE,
    AbstentionGate,
    CitationVerifier,
    ConflictDetector,
)
from app.schemas.dossier import (
    ActionPlan,
    ChecklistItem,
    LegalDossierResponse,
    MissingInfoItem,
    ProcedureStep,
    SourceCitation,
    VerificationReport,
)
from app.schemas.legal import RetrievedChunk


class GroundedLegalGenerator:
    """
    Produces verified, structured 10-step legal dossiers from retrieved statutory chunks.
    Enforces strict abstention, citation verification, and cross-statute conflict detection.
    """

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.abstention_gate = AbstentionGate(
            min_score=settings.min_evidence_score,
            min_coverage=settings.min_evidence_coverage,
        )

    def generate(
        self,
        query: str,
        retrieved: List[RetrievedChunk],
    ) -> LegalDossierResponse:
        abstain, evidence_score, coverage, reason = self.abstention_gate.evaluate(
            query=query,
            retrieved=retrieved,
        )

        if abstain:
            return LegalDossierResponse(
                isInsufficient=True,
                understanding=ABSTENTION_MESSAGE,
                applicableProcess="Insufficient verified statutory authority in current corpus.",
                missingInfo=[
                    MissingInfoItem(
                        item="Applicable statutory Act, Rule, or Gazette Notification",
                        whyItMatters=(
                            "Lexora refuses to fabricate procedural steps without verified "
                            "statutory backing. Upload the relevant statute via the Corpus tab."
                        ),
                    )
                ],
                risks=[
                    "Proceeding without verifying the governing statute can cause missed limitation deadlines or improper forum filing."
                ],
                verification=VerificationReport(
                    verifiedCitations=[],
                    unverifiedCitations=[],
                    abstentionTriggered=True,
                    abstentionReason=reason,
                    evidenceScore=evidence_score,
                    evidenceCoverage=coverage,
                ),
            )

        # Optional LLM structured generation when explicitly configured
        if self.settings.llm_provider == "openai" and self.settings.openai_api_key:
            llm_dossier = self._try_openai_structured(query, retrieved, evidence_score, coverage)
            if llm_dossier is not None:
                return llm_dossier

        return self._build_deterministic_dossier(query, retrieved, evidence_score, coverage)

    def _try_openai_structured(
        self,
        query: str,
        retrieved: List[RetrievedChunk],
        evidence_score: float,
        coverage: float,
    ) -> Optional[LegalDossierResponse]:
        try:
            from langchain_openai import ChatOpenAI

            context_blocks = "\n\n".join(
                f"[{i + 1}] {r.chunk.metadata.document_title} | "
                f"{r.chunk.metadata.section_number} ({r.chunk.metadata.clause or 'General'}), "
                f"Page {r.chunk.metadata.page_number}, Tier {r.chunk.metadata.tier}\n"
                f"{r.chunk.text}"
                for i, r in enumerate(retrieved)
            )
            prompt = (
                "You are Lexora, a strictly grounded Indian procedural legal assistant.\n"
                "Answer ONLY using the retrieved statutory sources below. Do NOT invent "
                "sections, fees, deadlines, or portals. Cite exact document title, section "
                "number, and page number in every ProcedureStep.source.\n\n"
                f"USER SITUATION:\n{query}\n\n"
                f"RETRIEVED STATUTORY SOURCES:\n{context_blocks}"
            )
            llm = ChatOpenAI(
                model=self.settings.llm_model,
                api_key=self.settings.openai_api_key,
                temperature=0.0,
            )
            structured = llm.with_structured_output(LegalDossierResponse)
            dossier: LegalDossierResponse = structured.invoke(prompt)

            # Enforce server-side verification and conflict detection regardless of LLM output
            verified, unverified = CitationVerifier.verify_steps(dossier.procedureSteps, retrieved)
            dossier.conflicts = ConflictDetector.detect(retrieved)
            dossier.sources = self._to_source_citations(retrieved)
            dossier.verification = VerificationReport(
                verifiedCitations=verified,
                unverifiedCitations=unverified,
                abstentionTriggered=dossier.isInsufficient,
                evidenceScore=evidence_score,
                evidenceCoverage=coverage,
            )
            return dossier
        except Exception:
            return None

    def _build_deterministic_dossier(
        self,
        query: str,
        retrieved: List[RetrievedChunk],
        evidence_score: float,
        coverage: float,
    ) -> LegalDossierResponse:
        primary = retrieved[0].chunk
        pm = primary.metadata

        sources = self._to_source_citations(retrieved)
        conflicts = ConflictDetector.detect(retrieved)

        steps: List[ProcedureStep] = []
        for idx, item in enumerate(retrieved, start=1):
            m = item.chunk.metadata
            src_label = f"{m.document_title}, {m.section_number} (Page {m.page_number})"
            excerpt = item.chunk.text.split("\n")[1] if "\n" in item.chunk.text else item.chunk.text
            steps.append(
                ProcedureStep(
                    stepNumber=idx,
                    action=f"Apply {m.section_number}: {m.section_title or m.document_title}",
                    whatYouNeedToDo=excerpt[:420],
                    whyRequired=f"Mandated under Tier {m.tier} authority ({m.authority}).",
                    documentsRequired="Written application/notice, supporting transactional records, and identity proof.",
                    whereToSubmit=m.portal or "Designated statutory registry or filing office.",
                    fees=m.fees or "As prescribed by applicable statutory rules.",
                    expectedNextStep=(
                        "Registry scrutiny and statutory notice/hearing schedule."
                        if idx == len(retrieved)
                        else f"Proceed to Step {idx + 1} within the prescribed timeline."
                    ),
                    deadline=m.deadlines or "Within the applicable statutory limitation period.",
                    source=src_label,
                )
            )

        checklist = [
            ChecklistItem(
                name="Written Statutory Notice / Complaint Application",
                requiredType="Signed Original",
                why=f"Required to invoke {pm.section_number} under {pm.document_title}.",
                submitTo=pm.portal or "Competent filing registry",
            ),
            ChecklistItem(
                name="Transaction Receipts, Invoices & Written Correspondence",
                requiredType="Attested Photocopy",
                why="Establishes factual cause of action, consideration, and prior demand.",
                submitTo=pm.portal or "Competent filing registry",
            ),
            ChecklistItem(
                name="Dispatch Proof / Bank Return Memo (if applicable)",
                requiredType="Original + Certified Copy",
                why="Fixes the statutory limitation start date for compliance windows.",
                submitTo=pm.portal or "Competent filing registry",
            ),
            ChecklistItem(
                name="Supporting Affidavit & Identity Proof",
                requiredType="Notarized Original",
                why="Verifies standing and factual averments before the adjudicating authority.",
                submitTo=pm.portal or "Competent filing registry",
            ),
        ]

        verified, unverified = CitationVerifier.verify_steps(steps, retrieved)

        unique_portals = list(
            dict.fromkeys(r.chunk.metadata.portal for r in retrieved if r.chunk.metadata.portal)
        )
        fee_lines = list(
            dict.fromkeys(
                f"{r.chunk.metadata.section_number}: {r.chunk.metadata.fees} | Deadline: {r.chunk.metadata.deadlines}"
                for r in retrieved
            )
        )

        return LegalDossierResponse(
            isInsufficient=False,
            understanding=(
                f"Based on your query, the primary governing provision identified is "
                f"{pm.section_number} of {pm.document_title} ({pm.authority})."
            ),
            applicableProcess=f"{pm.document_title} — {pm.section_number}: {pm.section_title}",
            procedureSteps=steps,
            documentChecklist=checklist,
            authoritiesPortals=" ; ".join(unique_portals) or "Designated statutory forum registry.",
            feesAndDeadlines=" | ".join(fee_lines),
            actionPlan=ActionPlan(
                today=[
                    f"Preserve originals supporting your claim under {pm.section_number}.",
                    "Draft and verify exact dates for limitation computation.",
                ],
                afterSubmission=[
                    "Retain the stamped filing acknowledgment, RPAD receipt, or e-filing diary number.",
                    "Track scrutiny defects and respond within the registry cure window.",
                ],
                beforeDeadline=[
                    f"Verify compliance with: {pm.deadlines or 'prescribed statutory limitation period'}.",
                    "Confirm court fee payment and jurisdiction before final submission.",
                ],
            ),
            missingInfo=[
                MissingInfoItem(
                    item="Exact date of cause of action / notice receipt",
                    whyItMatters="Required to compute the exact final filing deadline with zero margin for delay.",
                ),
                MissingInfoItem(
                    item="Specific city/state and disputed claim value",
                    whyItMatters="Determines territorial jurisdiction and applicable state court fee schedule.",
                ),
            ],
            risks=[
                "Missing a statutory notice or filing limitation period can bar relief permanently.",
                "Verify whether state-specific amendments or local rules override general provisions.",
            ],
            conflicts=conflicts,
            sources=sources,
            verification=VerificationReport(
                verifiedCitations=verified,
                unverifiedCitations=unverified,
                abstentionTriggered=False,
                evidenceScore=evidence_score,
                evidenceCoverage=coverage,
            ),
        )

    @staticmethod
    def _to_source_citations(retrieved: List[RetrievedChunk]) -> List[SourceCitation]:
        return [
            SourceCitation(
                documentId=r.chunk.metadata.document_id,
                documentTitle=r.chunk.metadata.document_title,
                tier=r.chunk.metadata.tier,
                authority=r.chunk.metadata.authority,
                jurisdiction=r.chunk.metadata.jurisdiction,
                sectionNumber=r.chunk.metadata.section_number,
                clause=r.chunk.metadata.clause,
                pageNumber=r.chunk.metadata.page_number,
                content=r.chunk.text,
                fees=r.chunk.metadata.fees,
                deadlines=r.chunk.metadata.deadlines,
                portal=r.chunk.metadata.portal,
                score=r.score,
                retrievalSource=r.retrieval_source,
            )
            for r in retrieved
        ]
