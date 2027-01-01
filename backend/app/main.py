import time
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import Settings, settings as default_settings
from app.db.audit import AuditLogger
from app.generation.generator import GroundedLegalGenerator
from app.ingestion.user_sources import chunks_from_request, describe_documents
from app.pipeline import BasicRAGPipeline, SaveError
from app.schemas.dossier import CustomDocumentRequest, LegalDossierResponse, QueryRequest
from app.security.auth import (
    allowed_tiers_for_role, authenticate_request, check_auth_settings, require_min_role,
)
from app.workflows.ask import ask
from app.workflows.legal_graph import LegalWorkflowRunner
from app.workflows.mcp_tools import LexoraMCPToolset


def create_app(custom_settings: Optional[Settings] = None) -> FastAPI:
    cfg = custom_settings or default_settings

    check_auth_settings(cfg)

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        if _app.state.pipeline is None:
            _app.state.pipeline = BasicRAGPipeline(cfg)
            _app.state.generator = GroundedLegalGenerator(cfg)
        if _app.state.audit is None:
            _app.state.audit = AuditLogger(cfg.database_url)
        _app.state.pipeline.seed_if_needed()
        yield

    app = FastAPI(
        title="Lexora Procedural Legal RAG API",
        version="7.0.0",
        description=(
            "Answers questions about Indian legal procedure with exact quotes from the indexed law, "
            "each checked against its source, or says that the library does not cover the question."
        ),
        lifespan=lifespan,
    )

    origins = [o.strip() for o in cfg.api_cors_origins.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "X-API-Key"],
    )

    app.state.pipeline = None
    app.state.generator = None
    app.state.audit = None
    app.state.metrics = {
        "requests_total": 0,
        "queries_total": 0,
        "abstentions_total": 0,
        "documents_added_total": 0,
        "total_latency_ms": 0.0,
    }

    @app.middleware("http")
    async def timing_middleware(request: Request, call_next):
        start = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        app.state.metrics["requests_total"] += 1
        app.state.metrics["total_latency_ms"] += elapsed_ms
        response.headers["X-Process-Time-Ms"] = f"{elapsed_ms:.2f}"
        return response

    def get_pipeline() -> BasicRAGPipeline:
        if app.state.pipeline is None:
            app.state.pipeline = BasicRAGPipeline(cfg)
        return app.state.pipeline

    def get_generator() -> GroundedLegalGenerator:
        if app.state.generator is None:
            app.state.generator = GroundedLegalGenerator(cfg)
        return app.state.generator

    def get_audit() -> AuditLogger:
        if app.state.audit is None:
            app.state.audit = AuditLogger(cfg.database_url)
        return app.state.audit

    @app.get("/health")
    def health() -> Dict[str, Any]:
        pipeline = get_pipeline()
        return {
            "status": "ok",
            "version": "7.0.0",
            "collection": cfg.qdrant_collection,
            "indexed_chunks": pipeline.store.count(),
            "bm25_chunks": pipeline.bm25.count(),
            "embedding_provider": cfg.embedding_provider,
            "reranker_provider": cfg.reranker_provider,
            "llm_provider": cfg.llm_provider,
            "scores_measured_for_this_setup": get_generator().gate.calibrated,
            "auth_required": cfg.require_auth,
        }

    @app.get("/metrics")
    def metrics() -> Dict[str, Any]:
        m = app.state.metrics
        avg_ms = (m["total_latency_ms"] / m["requests_total"]) if m["requests_total"] else 0.0
        return {
            "requests_total": m["requests_total"],
            "queries_total": m["queries_total"],
            "abstentions_total": m["abstentions_total"],
            "documents_added_total": m["documents_added_total"],
            "avg_latency_ms": round(avg_ms, 2),
        }

    def record_query(principal, action: str, endpoint: str, dossier: LegalDossierResponse) -> None:
        # The question itself is not written to the log: it can hold private facts about a case.
        app.state.metrics["queries_total"] += 1
        if dossier.isInsufficient:
            app.state.metrics["abstentions_total"] += 1
        used = ", ".join(f"{s.documentId}@{s.version} {s.sectionNumber}" for s in dossier.sources)
        get_audit().log(
            actor=principal.actor, role=principal.role, action=action, endpoint=endpoint,
            status="abstained" if dossier.isInsufficient else "ok",
            detail=used or (dossier.verification.abstentionReason or ""),
        )

    @app.get("/api/documents")
    def list_documents(request: Request) -> List[Dict[str, Any]]:
        principal = authenticate_request(request, cfg)
        return describe_documents(get_pipeline().store.list_all_chunks(), allowed_tiers_for_role(principal.role))

    @app.post("/api/documents", status_code=201)
    def add_document(req: CustomDocumentRequest, request: Request) -> Dict[str, Any]:
        principal = authenticate_request(request, cfg)
        require_min_role(principal, "analyst")
        try:
            chunks = chunks_from_request(req)
        except ValueError as err:
            raise HTTPException(status_code=422, detail=str(err)) from err
        doc_id = chunks[0].metadata.document_id
        saved = get_pipeline().save_version(chunks)  # raises unless storage gives every passage back
        app.state.metrics["documents_added_total"] += 1
        get_audit().log(
            actor=principal.actor, role=principal.role, action="document.add", endpoint="/api/documents",
            status="ok", detail=f"doc_id={doc_id}, version={chunks[0].metadata.version}, chunks={saved}",
        )
        stored = describe_documents(get_pipeline().store.list_all_chunks(), range(1, 9))
        document = next((d for d in stored if d["id"] == doc_id and d["version"] == chunks[0].metadata.version), None)
        if document is None or saved != len(req.sections):
            raise HTTPException(status_code=500, detail="The source could not be confirmed in the library.")
        return {"document_id": doc_id, "confirmed_sections": saved, "document": document}

    @app.exception_handler(SaveError)
    def not_saved(_request: Request, err: SaveError) -> JSONResponse:
        return JSONResponse(status_code=500, content={"detail": str(err)})

    @app.post("/api/query", response_model=LegalDossierResponse)
    def query_legal(req: QueryRequest, request: Request) -> LegalDossierResponse:
        principal = authenticate_request(request, cfg)
        dossier = ask(get_pipeline(), get_generator(), req, allowed_tiers_for_role(principal.role))
        record_query(principal, "legal.query", "/api/query", dossier)
        return dossier

    @app.post("/api/workflow/query")
    def workflow_query(req: QueryRequest, request: Request) -> Dict[str, Any]:
        principal = authenticate_request(request, cfg)
        runner = LegalWorkflowRunner(get_pipeline(), get_generator())
        state = runner.run(req, allowed_tiers_for_role(principal.role))
        record_query(principal, "workflow.query", "/api/workflow/query", state["dossier"])
        return {
            "subQueries": state["sub_queries"],
            "trace": state["trace"],
            "dossier": state["dossier"].model_dump(mode="json"),
        }

    @app.get("/api/mcp/tools")
    def list_mcp_tools(request: Request) -> Dict[str, Any]:
        principal = authenticate_request(request, cfg)
        toolset = LexoraMCPToolset(get_pipeline(), get_generator(), allowed_tiers_for_role(principal.role))
        return {"tools": toolset.list_tools()}

    @app.get("/api/audit-logs")
    def get_audit_logs(request: Request, limit: int = 50) -> Dict[str, Any]:
        principal = authenticate_request(request, cfg)
        require_min_role(principal, "admin")
        return {"logs": get_audit().recent(limit=min(max(limit, 1), 200))}

    return app


app = create_app()
