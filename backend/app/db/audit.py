from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List

from sqlalchemy import DateTime, Integer, String, Text, create_engine, desc, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker
from sqlalchemy.pool import StaticPool


class Base(DeclarativeBase):
    pass


class AuditLogRecord(Base):
    """Immutable audit log entry compatible with PostgreSQL and SQLite."""

    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    actor: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)
    action: Mapped[str] = mapped_column(String(80), nullable=False)
    endpoint: Mapped[str] = mapped_column(String(160), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    detail: Mapped[str] = mapped_column(Text, default="", nullable=False)


class AuditLogger:
    """SQLAlchemy-backed audit logger supporting PostgreSQL and local SQLite."""

    def __init__(self, database_url: str) -> None:
        connect_args = {}
        kwargs = {}

        if database_url.startswith("sqlite"):
            connect_args = {"check_same_thread": False}
            if ":memory:" in database_url:
                kwargs["poolclass"] = StaticPool
            elif database_url.startswith("sqlite:///"):
                db_path = Path(database_url.removeprefix("sqlite:///"))
                db_path.parent.mkdir(parents=True, exist_ok=True)

        self.engine = create_engine(database_url, connect_args=connect_args, **kwargs)
        Base.metadata.create_all(self.engine)
        self.SessionLocal = sessionmaker(bind=self.engine, expire_on_commit=False)

    def log(
        self,
        actor: str,
        role: str,
        action: str,
        endpoint: str,
        status: str,
        detail: str = "",
    ) -> None:
        with self.SessionLocal() as session:
            entry = AuditLogRecord(
                actor=actor,
                role=role,
                action=action,
                endpoint=endpoint,
                status=status,
                detail=detail[:500],
            )
            session.add(entry)
            session.commit()

    def recent(self, limit: int = 50) -> List[Dict]:
        with self.SessionLocal() as session:
            stmt = select(AuditLogRecord).order_by(desc(AuditLogRecord.id)).limit(limit)
            rows = session.scalars(stmt).all()
            return [
                {
                    "id": r.id,
                    "created_at": r.created_at.isoformat() if r.created_at else None,
                    "actor": r.actor,
                    "role": r.role,
                    "action": r.action,
                    "endpoint": r.endpoint,
                    "status": r.status,
                    "detail": r.detail,
                }
                for r in rows
            ]
