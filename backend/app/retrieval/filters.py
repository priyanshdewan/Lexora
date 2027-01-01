from typing import Optional

from app.schemas.legal import LegalChunkMetadata, MetadataFilter

ALL_INDIA = {"india", "national", "all india"}


def same_place(jurisdiction: str, state: Optional[str]) -> bool:
    place = jurisdiction.strip().lower()
    return place in ALL_INDIA or (state is not None and place == state.strip().lower())


def matches_metadata_filter(meta: LegalChunkMetadata, wanted: Optional[MetadataFilter]) -> bool:
    """The single rule for whether a passage may be used. Both searches call it."""
    if wanted is None:
        return True
    if wanted.document_id and meta.document_id != wanted.document_id:
        return False
    if wanted.category and meta.category.lower() != wanted.category.lower():
        return False
    if wanted.authority and wanted.authority.lower() not in meta.authority.lower():
        return False
    if wanted.max_tier is not None and meta.tier > wanted.max_tier:
        return False
    if wanted.tiers is not None and meta.tier not in wanted.tiers:
        return False
    if wanted.as_of is not None and not meta.in_force_on(wanted.as_of):
        return False
    return same_place(meta.jurisdiction, wanted.state)
