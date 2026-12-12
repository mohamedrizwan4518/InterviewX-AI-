from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

from sqlalchemy.orm import Session

from app.models.entities import InterviewRecording


def purge_expired_recordings(db: Session) -> int:
    """Delete recordings whose retention window has expired."""
    now = datetime.now(timezone.utc)
    records = db.query(InterviewRecording).all()
    removed = 0
    for rec in records:
        created = rec.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        if now - created > timedelta(days=rec.retention_days):
            Path(rec.file_path).unlink(missing_ok=True)
            db.delete(rec)
            removed += 1
    if removed:
        db.commit()
    return removed
