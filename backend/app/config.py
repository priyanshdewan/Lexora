from typing import Literal, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuration for the Lexora Legal RAG backend."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Embeddings: "bge-m3", "openai", or "local-hash" (fast offline/test fallback)
    embedding_provider: Literal["bge-m3", "openai", "local-hash"] = "bge-m3"
    embedding_model: str = "BAAI/bge-m3"
    openai_api_key: Optional[str] = None

    # Qdrant vector database
    qdrant_mode: Literal["memory", "local", "remote"] = "local"
    qdrant_path: str = "./data/qdrant"
    qdrant_url: str = "http://localhost:6333"
    qdrant_api_key: Optional[str] = None
    qdrant_collection: str = "lexora_statutes"

    # Chunking parameters
    chunk_size: int = 800
    chunk_overlap: int = 120

    # Document processing
    enable_docling: bool = False
    enable_ocr_fallback: bool = True

    # Phase 2: Hybrid Retrieval & Reranking
    rrf_k: int = 60
    dense_weight: float = 1.0
    bm25_weight: float = 1.0
    candidate_pool_size: int = 12
    reranker_provider: Literal["cohere", "cross-encoder", "lexical-tier", "none"] = "lexical-tier"
    reranker_model: str = "BAAI/bge-reranker-base"
    cohere_api_key: Optional[str] = None
    cohere_rerank_model: str = "rerank-v3.5"

    # Phase 3: Grounded Generation & FastAPI
    llm_provider: Literal["openai", "deterministic"] = "deterministic"
    llm_model: str = "gpt-4o-mini"
    # Used until the setup has been measured with `python -m evals.calibrate` (see retrieval/evidence.py)
    min_evidence: float = 4.0
    api_cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Phase 6: Security, Database, Object Storage & Deployment
    require_auth: bool = False
    # "key:role" pairs separated by commas. There are no default keys.
    api_keys: str = ""
    database_url: str = "sqlite:///./data/lexora_audit.db"
    object_storage_backend: Literal["local", "s3"] = "local"
    object_storage_path: str = "./data/uploads"
    s3_endpoint_url: Optional[str] = None
    s3_bucket: str = "lexora-statutes"
    s3_access_key: Optional[str] = None
    s3_secret_key: Optional[str] = None


settings = Settings()
