"""Minimum scores measured for each embedding and reranker setup by `python -m evals.calibrate`."""
import json
from pathlib import Path
from typing import Optional, Tuple

from app.config import Settings

FILE = Path(__file__).with_name("calibration.json")


def setup_name(settings: Settings) -> str:
    embedding = settings.embedding_provider
    if embedding != "local-hash":
        embedding += f":{settings.embedding_model}"
    reranker = settings.reranker_provider
    reranker += {"cohere": f":{settings.cohere_rerank_model}", "cross-encoder": f":{settings.reranker_model}"}.get(reranker, "")
    return f"{embedding} + {reranker}"


def limits_for(settings: Settings) -> Tuple[float, Optional[float], bool]:
    """(minimum evidence, minimum ranking score or None, whether this setup was measured)"""
    measured = json.loads(FILE.read_text(encoding="utf-8"))["setups"] if FILE.exists() else {}
    row = measured.get(setup_name(settings))
    if row is None:
        return settings.min_evidence, None, False
    return row["min_evidence"], row["min_rank_score"], True
