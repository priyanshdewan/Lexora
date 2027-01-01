from typing import Optional

from qdrant_client.models import FieldCondition, Filter, MatchAny, MatchValue, Range

from app.schemas.legal import LegalChunkMetadata, MetadataFilter


def matches_metadata_filter(
    meta: LegalChunkMetadata,
    metadata_filter: Optional[MetadataFilter],
) -> bool:
    """In-memory metadata filter check matching Qdrant filter semantics."""
    if metadata_filter is None:
        return True

    if metadata_filter.document_id and meta.document_id != metadata_filter.document_id:
        return False

    if metadata_filter.category and meta.category.lower() != metadata_filter.category.lower():
        return False

    if metadata_filter.jurisdiction and (
        metadata_filter.jurisdiction.lower() not in meta.jurisdiction.lower()
    ):
        return False

    if metadata_filter.authority and (
        metadata_filter.authority.lower() not in meta.authority.lower()
    ):
        return False

    if metadata_filter.max_tier is not None and meta.tier > metadata_filter.max_tier:
        return False

    if metadata_filter.tiers and meta.tier not in metadata_filter.tiers:
        return False

    if metadata_filter.effective_after:
        if not meta.effective_date or meta.effective_date < metadata_filter.effective_after:
            return False

    return True


def build_qdrant_filter(metadata_filter: Optional[MetadataFilter]) -> Optional[Filter]:
    """Converts exact/range MetadataFilter fields into a Qdrant Filter object."""
    if metadata_filter is None:
        return None

    must = []
    if metadata_filter.document_id:
        must.append(
            FieldCondition(
                key="document_id",
                match=MatchValue(value=metadata_filter.document_id),
            )
        )
    if metadata_filter.category:
        must.append(
            FieldCondition(
                key="category",
                match=MatchValue(value=metadata_filter.category),
            )
        )
    if metadata_filter.max_tier is not None:
        must.append(
            FieldCondition(
                key="tier",
                range=Range(lte=metadata_filter.max_tier),
            )
        )
    if metadata_filter.tiers:
        must.append(
            FieldCondition(
                key="tier",
                match=MatchAny(any=metadata_filter.tiers),
            )
        )

    return Filter(must=must) if must else None
