from datetime import datetime, timezone
from pathlib import Path
from typing import List, Literal

from pydantic import BaseModel, Field


class HumanReviewEntry(BaseModel):
    """Structured legal expert review record for continuous QA and regression tracking."""

    case_id: str
    reviewer: str
    reviewed_at: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )
    citation_accuracy: Literal[1, 2, 3, 4, 5]
    procedural_completeness: Literal[1, 2, 3, 4, 5]
    abstention_appropriateness: Literal["pass", "fail", "n/a"] = "n/a"
    verdict: Literal["approved", "needs_revision", "rejected"]
    comments: str = ""


class HumanReviewLog:
    """JSONL-backed store for human legal expert review annotations."""

    def __init__(self, log_path: str | Path) -> None:
        self.log_path = Path(log_path)

    def append(self, entry: HumanReviewEntry) -> None:
        self.log_path.parent.mkdir(parents=True, exist_ok=True)
        with self.log_path.open("a", encoding="utf-8") as f:
            f.write(entry.model_dump_json() + "\n")

    def load_all(self) -> List[HumanReviewEntry]:
        if not self.log_path.exists():
            return []
        entries: List[HumanReviewEntry] = []
        for line in self.log_path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                entries.append(HumanReviewEntry.model_validate_json(line))
        return entries
