from typing import Any, Callable, Dict, List

from app.generation.generator import GroundedLegalGenerator
from app.generation.verifier import CitationVerifier
from app.pipeline import BasicRAGPipeline
from app.schemas.dossier import ProcedureStep
from app.schemas.legal import MetadataFilter


MCP_TOOL_SCHEMAS: List[Dict[str, Any]] = [
    {
        "name": "search_statutes",
        "description": "Run hybrid BM25 + Qdrant search with optional metadata filters across Lexora's statutory corpus.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string"},
                "top_k": {"type": "integer", "default": 4},
                "document_id": {"type": "string"},
                "max_tier": {"type": "integer"},
            },
            "required": ["query"],
        },
    },
    {
        "name": "verify_citation",
        "description": "Verify whether a cited statute section exists in the retrieved statutory corpus.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string"},
                "source_citation": {"type": "string"},
            },
            "required": ["query", "source_citation"],
        },
    },
    {
        "name": "draft_procedural_dossier",
        "description": "Generate a verified 10-step procedural legal dossier with conflict detection and abstention.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string"},
                "top_k": {"type": "integer", "default": 4},
            },
            "required": ["query"],
        },
    },
]


class LexoraMCPToolset:
    """MCP-compatible tool registry exposing Lexora's verified legal RAG capabilities."""

    def __init__(
        self,
        pipeline: BasicRAGPipeline,
        generator: GroundedLegalGenerator,
    ) -> None:
        self.pipeline = pipeline
        self.generator = generator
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

    def search_statutes(
        self,
        query: str,
        top_k: int = 4,
        document_id: str | None = None,
        max_tier: int | None = None,
    ) -> Dict[str, Any]:
        meta_filter = MetadataFilter(document_id=document_id, max_tier=max_tier)
        results = self.pipeline.retrieve_hybrid(query=query, top_k=top_k, metadata_filter=meta_filter)
        return {"results": [r.model_dump() for r in results]}

    def verify_citation(self, query: str, source_citation: str) -> Dict[str, Any]:
        retrieved = self.pipeline.retrieve_hybrid(query=query, top_k=4)
        step = ProcedureStep(
            stepNumber=1,
            action="Citation Check",
            whatYouNeedToDo="",
            whyRequired="",
            documentsRequired="",
            whereToSubmit="",
            fees="",
            expectedNextStep="",
            deadline="",
            source=source_citation,
        )
        verified, unverified = CitationVerifier.verify_steps([step], retrieved)
        return {
            "is_verified": len(verified) > 0 and len(unverified) == 0,
            "verified": verified,
            "unverified": unverified,
        }

    def draft_procedural_dossier(self, query: str, top_k: int = 4) -> Dict[str, Any]:
        retrieved = self.pipeline.retrieve_hybrid(query=query, top_k=top_k)
        dossier = self.generator.generate(query=query, retrieved=retrieved)
        return dossier.model_dump()
