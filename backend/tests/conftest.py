import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.generation.generator import GroundedLegalGenerator
from app.main import create_app
from app.pipeline import BasicRAGPipeline

KEYS = "viewer-key-for-tests-1:viewer,analyst-key-for-tests:analyst,admin-key-for-tests-1:admin"


def make_settings(**changes) -> Settings:
    base = dict(
        _env_file=None, embedding_provider="local-hash", qdrant_mode="memory", reranker_provider="lexical-tier",
        llm_provider="deterministic", database_url="sqlite:///:memory:",
    )
    return Settings(**{**base, **changes})


@pytest.fixture
def pipeline():
    p = BasicRAGPipeline(make_settings())
    p.seed_if_needed()
    return p


@pytest.fixture
def generator():
    return GroundedLegalGenerator(make_settings())


@pytest.fixture
def client():
    with TestClient(create_app(make_settings())) as c:
        yield c


@pytest.fixture
def locked_client():
    with TestClient(create_app(make_settings(require_auth=True, api_keys=KEYS))) as c:
        yield c


@pytest.fixture
def source():
    return {
        "id": "doc-custom-shops", "title": "Springfield Shops Rules", "authority": "Springfield Council", "tier": 8,
        "sections": [{
            "sectionNumber": "Rule 4", "title": "Refunds at shops",
            "content": "A shopkeeper shall refund the price within ten days of a written demand.",
        }],
    }
