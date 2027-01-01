from datetime import date
from typing import Any, Callable, Dict, Iterable, List, Optional

from app.generation.generator import GroundedLegalGenerator
from app.generation.verifier import ClaimVerifier
from app.pipeline import BasicRAGPipeline
from app.schemas.dossier import QueryRequest
from app.schemas.legal import LegalChunk, LegalChunkMetadata, provision_key
from app.workflows.ask import ask, limits_of

_TEXT = {"type": "string"}
_DATE = {"type": "string", "format": "date", "description": "Use the wording in force on this day (default: today)"}

MCP_TOOL_SCHEMAS: List[Dict[str, Any]] = [
    {
        "name": "search_statutes",
        "description": "Search the library. Returns exact passages with their source, version and dates.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": _TEXT, "top_k": {"type": "integer", "default": 4}, "document_id": _TEXT,
                "max_tier": {"type": "integer"}, "event_date": _DATE, "state": _TEXT,
            },
            "required": ["query"],
        },
    },
    {
        "name": "verify_citation",
        "description": "Check that a section contains the quoted words, and that a claim says no more than the quote.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "document_title": _TEXT, "section_number": _TEXT, "quote": _TEXT, "claim": _TEXT,
                "event_date": _DATE, "state": _TEXT,
            },
            "required": ["document_title", "section_number", "quote"],
        },
    },
    {
        "name": "draft_procedural_dossier",
        "description": "Answer a question with checked quotes, or say that the library does not cover it.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": _TEXT, "top_k": {"type": "integer", "default": 4}, "event_date": _DATE, "state": _TEXT,
            },
            "required": ["query"],
        },
    },
]


class LexoraMCPToolset:
    """Tools for other assistants. They see only the source tiers the caller's role may see."""

    def __init__(self, pipeline: BasicRAGPipeline, generator: GroundedLegalGenerator, tiers: Iterable[int]) -> None:
        self.pipeline = pipeline
        self.generator = generator
        self.tiers = list(tiers)
        self._handlers: Dict[str, Callable[..., Dict[str, Any]]] = {
            "search_statutes": self.search_statutes,
            "verify_citation": self.verify_citation,
            "draft_procedural_dossier": self.draft_procedural_dossier,
        }

    def list_tools(self) -> List[Dict[str, Any]]:
        return MCP_TOOL_SCHEMAS

    def call_tool(self, name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        if name not in self._handlers:
            raise ValueError(f"Unknown MCP tool: {name}")
        return self._handlers[name](**arguments)

    def search_statutes(self, query: str, top_k: int = 4, **options: Any) -> Dict[str, Any]:
        req = QueryRequest(query=query, top_k=top_k, **options)
        found = self.pipeline.retrieve_hybrid(req.query, top_k=req.top_k, metadata_filter=limits_of(req, self.tiers))
        return {"results": [r.model_dump(mode="json", exclude={"chunk": {"metadata": {"search_terms"}}}) for r in found]}

    def verify_citation(
        self, document_title: str, section_number: str, quote: str, claim: Optional[str] = None,
        event_date: Optional[date] = None, state: Optional[str] = None,
    ) -> Dict[str, Any]:
        where = limits_of(QueryRequest(query=document_title, event_date=event_date, state=state), self.tiers)
        wanted = provision_key(
            LegalChunk(id="", text="", metadata=LegalChunkMetadata(
                document_id="", document_title=document_title, section_number=section_number))
        )
        same = [c for c in self.pipeline.usable_chunks(where) if provision_key(c) == wanted]
        if not same:
            return {"is_verified": False, "reason": "That section is not in the library for this date, place and role."}
        for chunk in same:
            start = chunk.text.find(quote) if quote.strip() else -1
            if start < 0:
                continue
            made = self.generator.make_claim(chunk, "rule", start, start + len(quote), text=claim)
            problem = ClaimVerifier.problem(made, chunk)
            return {
                "is_verified": problem is None, "reason": problem or "The source supports it.",
                "page": made.pageNumber, "version": chunk.metadata.version, "provenance": chunk.metadata.provenance,
            }
        return {"is_verified": False, "reason": "The quoted words are not in that section."}

    def draft_procedural_dossier(self, query: str, top_k: int = 4, **options: Any) -> Dict[str, Any]:
        req = QueryRequest(query=query, top_k=top_k, **options)
        return ask(self.pipeline, self.generator, req, self.tiers).model_dump(mode="json")
