"""Loads the official library: exact section text from India Code (see scripts/build_official_corpus.py)."""
import json
import uuid
from functools import lru_cache
from pathlib import Path
from typing import Dict, List

from app.schemas.legal import LegalChunk, LegalChunkMetadata

HERE = Path(__file__).parent


@lru_cache
def search_hints() -> Dict:
    return json.loads((HERE / "search_hints.json").read_text(encoding="utf-8"))


@lru_cache
def official_corpus() -> Dict:
    return json.loads((HERE / "official_corpus.json").read_text(encoding="utf-8"))


def chunk_id(document_id: str, version: str, section: str, index: int) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"lexora:{document_id}:{version}:{section}:{index}"))


def build_seed_chunks() -> List[LegalChunk]:
    chunks: List[LegalChunk] = []
    for doc in official_corpus()["documents"]:
        hints = search_hints()["documents"].get(doc["id"], {})
        for idx, sec in enumerate(doc["sections"]):
            text, page_map = "", []
            for p in sec["paragraphs"]:
                if not page_map or page_map[-1][1] != p["page"]:
                    page_map.append((len(text), p["page"]))
                text += p["text"] + "\n"
            chunks.append(
                LegalChunk(
                    id=chunk_id(doc["id"], doc["version"], sec["section_number"], idx),
                    text=text.rstrip("\n"),
                    metadata=LegalChunkMetadata(
                        document_id=doc["id"], document_title=doc["title"], category=doc["category"], tier=doc["tier"],
                        authority=doc["authority"], jurisdiction=doc["jurisdiction"],
                        publication_date=doc["publication_date"], provenance="official", version=doc["version"],
                        edition=doc["edition"], source_url=doc["source_url"], source_sha256=doc["text_sha256"],
                        effective_from=sec["effective_from"], effective_basis=sec["effective_basis"],
                        section_number=sec["section_number"], clause=sec["clause"], section_title=sec["title"],
                        page_number=page_map[0][1], page_map=page_map, chunk_index=idx,
                        search_terms=f"{hints.get('words', '')} | {hints.get('sections', {}).get(sec['section_number'], '')}",
                    ),
                )
            )
    return chunks
