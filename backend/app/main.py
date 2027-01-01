import time
import uuid
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import Settings, settings as default_settings
from app.db.audit import AuditLogger
from app.generation.generator import GroundedLegalGenerator
from app.pipeline import BasicRAGPipeline
from app.schemas.dossier import CustomDocumentRequest, LegalDossierResponse, QueryRequest
from app.schemas.legal import LegalChunk, LegalChunkMetadata
from app.security.auth import allowed_tiers_for_role, authenticate_request, require_min_role
from app.workflows.legal_graph import LegalWorkflowRunner
from app.workflows.mcp_tools import LexoraMCPToolset


def create_app(custom_settings: Optional[Settings] = None) -> FastAPI:
    cfg = custom_settings or default_settings

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        if _app.state.pipeline is None:
            _app.state.pipeline = BasicRAGPipeline(cfg)
            _app.state.generator = GroundedLegalGenerator(cfg)
        if _app.state.audit is None:
            _app.state.audit = AuditLogger(cfg.database_url)
        if _app.state.pipeline.store.count() == 0:
            _app.state.pipeline.seed_initial_corpus()
        yield

    app = FastAPI(
        title="Lexora Procedural Legal RAG API",
        version="6.0.0",
        description=(
            "Source-grounded Indian procedural legal intelligence API with "
            "hybrid BM25 + Qdrant retrieval, RRF, reranking, citation verification, "
            "conflict detection, abstention, LangGraph workflows, MCP tools, RBAC, "
            "immutable audit logging, and monitoring."
        ),
        lifespan=lifespan,
    )

    origins = [o.strip() for o in cfg.api_cors_origins.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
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
            "version": "6.0.0",
            "collection": cfg.qdrant_collection,
            "indexed_chunks": pipeline.store.count(),
            "bm25_chunks": pipeline.bm25.count(),
            "embedding_provider": cfg.embedding_provider,
            "reranker_provider": cfg.reranker_provider,
            "llm_provider": cfg.llm_provider,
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

    @app.get("/api/documents")
    def list_documents(request: Request) -> List[Dict[str, Any]]:
        principal = authenticate_request(request, cfg)
        allowed = allowed_tiers_for_role(principal.role)
        pipeline = get_pipeline()
        chunks = pipeline.store.list_all_chunks()
        grouped: Dict[str, Dict[str, Any]] = {}
        for chunk in chunks:
            m = chunk.metadata
            if m.tier not in allowed:
                continue
            if m.document_id not in grouped:
                grouped[m.document_id] = {
                    "id": m.document_id,
                    "title": m.document_title,
                    "category": m.category,
                    "tier": m.tier,
                    "authority": m.authority,
                    "jurisdiction": m.jurisdiction,
                    "publicationDate": m.publication_date,
                    "effectiveDate": m.effective_date,
                    "sections": [],
                }
            grouped[m.document_id]["sections"].append(
                {
                    "sectionNumber": m.section_number,
                    "clause": m.clause,
                    "pageNumber": m.page_number,
                    "title": m.section_title,
                    "content": chunk.text,
                    "fees": m.fees,
                    "deadlines": m.deadlines,
                    "portal": m.portal,
                }
            )
        return list(grouped.values())

    @app.post("/api/documents")
    def add_document(req: CustomDocumentRequest, request: Request) -> Dict[str, Any]:
        principal = authenticate_request(request, cfg)
        require_min_role(principal, "analyst")
        pipeline = get_pipeline()
        doc_id = req.id or f"doc-custom-{uuid.uuid4().hex[:8]}"
        new_chunks: List[LegalChunk] = []
        for idx, sec in enumerate(req.sections):
            meta = LegalChunkMetadata(
                document_id=doc_id,
                document_title=req.title,
                category=req.category,
                tier=req.tier,
                authority=req.authority,
                jurisdiction=req.jurisdiction,
                publication_date=req.publicationDate,
                effective_date=req.effectiveDate,
                section_number=sec.sectionNumber,
                clause=sec.clause,
                page_number=sec.pageNumber,
                section_title=sec.title or sec.sectionNumber,
                chunk_index=idx,
                fees=sec.fees,
                deadlines=sec.deadlines,
                portal=sec.portal,
            )
            chunk_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"{doc_id}:{sec.sectionNumber}:{idx}"))
            text = (
                f"{req.title} | {sec.sectionNumber} ({sec.clause or 'General'}): "
                f"{sec.title or sec.sectionNumber}\n{sec.content}"
            )
            new_chunks.append(LegalChunk(id=chunk_id, text=text, metadata=meta))

        indexed = pipeline.store.upsert_chunks(new_chunks)
        pipeline.bm25.add_chunks(new_chunks)
        app.state.metrics["documents_added_total"] += 1
        get_audit().log(
            actor=principal.actor,
            role=principal.role,
            action="document.add",
            endpoint="/api/documents",
            status="ok",
            detail=f"doc_id={doc_id}, chunks={indexed}",
        )
        return {"document_id": doc_id, "indexed_chunks": indexed}

    @app.post("/api/query", response_model=LegalDossierResponse)
    def query_legal(req: QueryRequest, request: Request) -> LegalDossierResponse:
        principal = authenticate_request(request, cfg)
        pipeline = get_pipeline()
        generator = get_generator()
        retrieved = pipeline.retrieve_hybrid(
            query=req.query,
            top_k=req.top_k,
            metadata_filter=req.metadata_filter,
            use_reranker=req.use_reranker,
        )
        dossier = generator.generate(query=req.query, retrieved=retrieved)
        app.state.metrics["queries_total"] += 1
        if dossier.isInsufficient:
            app.state.metrics["abstentions_total"] += 1
        get_audit().log(
            actor=principal.actor,
            role=principal.role,
            action="legal.query",
            endpoint="/api/query",
            status="abstained" if dossier.isInsufficient else "ok",
            detail=req.query[:200],
        )
        return dossier

    @app.post("/api/workflow/query")
    def workflow_query(req: QueryRequest, request: Request) -> Dict[str, Any]:
        principal = authenticate_request(request, cfg)
        runner = LegalWorkflowRunner(get_pipeline(), get_generator())
        state = runner.run(
            query=req.query,
            top_k=req.top_k,
            metadata_filter=req.metadata_filter,
        )
        dossier = state["dossier"]
        app.state.metrics["queries_total"] += 1
        if dossier.isInsufficient:
            app.state.metrics["abstentions_total"] += 1
        get_audit().log(
            actor=principal.actor,
            role=principal.role,
            action="workflow.query",
            endpoint="/api/workflow/query",
            status="abstained" if dossier.isInsufficient else "ok",
            detail=f"hops={state.get('hops_completed', 1)} | {req.query[:160]}",
        )
        return {
            "subQueries": state.get("sub_queries", []),
            "hopsCompleted": state.get("hops_completed", 1),
            "trace": state.get("trace", []),
            "dossier": dossier.model_dump(),
        }

    @app.get("/api/mcp/tools")
    def list_mcp_tools(request: Request) -> Dict[str, Any]:
        authenticate_request(request, cfg)
        toolset = LexoraMCPToolset(get_pipeline(), get_generator())
        return {"tools": toolset.list_tools()}

    @app.get("/api/audit-logs")
    def get_audit_logs(request: Request, limit: int = 50) -> Dict[str, Any]:
        principal = authenticate_request(request, cfg)
        require_min_role(principal, "admin")
        return {"logs": get_audit().recent(limit=min(max(limit, 1), 200))}

    return app


app = create_app()
