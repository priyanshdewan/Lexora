"""Sources that people add themselves: turned into passages on the way in, and grouped again for the list."""
import hashlib
import uuid
from typing import Any, Dict, Iterable, List

from app.generation.verifier import looks_like_instructions
from app.ingestion.pdf_loader import text_quality
from app.ingestion.seed_corpus import chunk_id
from app.schemas.dossier import CustomDocumentRequest
from app.schemas.legal import LegalChunk, LegalChunkMetadata


def chunks_from_request(req: CustomDocumentRequest) -> List[LegalChunk]:
    for sec in req.sections:
        if looks_like_instructions(f"{sec.title}\n{sec.content}"):
            raise ValueError(f"{sec.sectionNumber} gives instructions to the assistant. Paste only the wording of the law.")
    if len({s.sectionNumber.lower() for s in req.sections}) != len(req.sections):
        raise ValueError("Two sections have the same number. Give each section once.")

    doc_id = req.id or f"doc-custom-{uuid.uuid4().hex[:8]}"
    wording = "\n\n".join(f"{s.sectionNumber}\n{s.title}\n{s.content}" for s in req.sections)
    digest = hashlib.sha256(wording.encode("utf-8")).hexdigest()
    chunks = []
    for idx, sec in enumerate(req.sections):
        chunks.append(
            LegalChunk(
                id=chunk_id(doc_id, digest[:12], sec.sectionNumber, idx),
                text=sec.content,
                metadata=LegalChunkMetadata(
                    document_id=doc_id, document_title=req.title, category=req.category, tier=req.tier,
                    authority=req.authority, jurisdiction=req.jurisdiction, publication_date=req.publicationDate,
                    provenance="user_supplied", version=digest[:12], edition=req.edition, source_url=req.sourceUrl,
                    source_sha256=digest, effective_from=req.effectiveFrom, effective_to=req.effectiveTo,
                    section_number=sec.sectionNumber, clause=sec.clause, section_title=sec.title,
                    page_number=sec.pageNumber, page_map=[(0, sec.pageNumber)], chunk_index=idx,
                    extraction_quality=text_quality(sec.content),
                ),
            )
        )
    return chunks


def describe_documents(chunks: List[LegalChunk], tiers: Iterable[int]) -> List[Dict[str, Any]]:
    """One entry per version of each document, with its sections in order."""
    allowed = set(tiers)
    grouped: Dict[tuple, Dict[str, Any]] = {}
    for chunk in sorted(chunks, key=lambda c: (c.metadata.document_title, c.metadata.version, c.metadata.chunk_index)):
        m = chunk.metadata
        if m.tier not in allowed:
            continue
        doc = grouped.setdefault(
            (m.document_id, m.version),
            {
                "id": m.document_id, "version": m.version, "title": m.document_title, "category": m.category,
                "tier": m.tier, "authority": m.authority, "jurisdiction": m.jurisdiction, "edition": m.edition,
                "publicationDate": m.publication_date, "provenance": m.provenance, "sourceUrl": m.source_url,
                "sourceSha256": m.source_sha256, "sections": [],
            },
        )
        doc["sections"].append(
            {
                "sectionNumber": m.section_number, "clause": m.clause, "title": m.section_title,
                "pageNumber": m.page_number, "content": chunk.text, "effectiveFrom": m.effective_from,
                "effectiveTo": m.effective_to, "effectiveBasis": m.effective_basis,
            }
        )
    return list(grouped.values())
