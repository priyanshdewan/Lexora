"""The one way a question is answered. The API, the workflow, the tools and the evaluation all use it."""
from datetime import date
from typing import Iterable

from app.schemas.dossier import LegalDossierResponse, QueryRequest
from app.schemas.legal import MetadataFilter


def limits_of(req: QueryRequest, tiers: Iterable[int]) -> MetadataFilter:
    """The access limits of the signed-in role always apply; a request can only narrow them."""
    return MetadataFilter(
        document_id=req.document_id, max_tier=req.max_tier, tiers=list(tiers),
        as_of=req.event_date or date.today(), state=req.state,
    )


def ask(pipeline, generator, req: QueryRequest, tiers: Iterable[int]) -> LegalDossierResponse:
    where = limits_of(req, tiers)
    found = pipeline.retrieve_hybrid(req.query, top_k=req.top_k, metadata_filter=where, use_reranker=req.use_reranker)
    return generator.answer(pipeline, req.query, found, where)
