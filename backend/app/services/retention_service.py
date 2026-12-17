"""Data retention & deletion policy.

Found-person images and their facial embeddings are biometric data. Policy:
- Reports whose status is terminal (Approved / Rejected / No Match) AND older
  than `found_data_retention_days` have their photo file and embedding rows
  purged. Report metadata is retained for audit/analytics.
- Pending-verification reports are never purged (family may still decide).
- Missing-person photos are retained while the case is active.
"""
import os
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import FaceEmbedding, FoundPersonReport, MatchStatus
from app.services.image_service import resolve_upload_path

TERMINAL_STATUSES = {MatchStatus.approved, MatchStatus.rejected, MatchStatus.no_match}


def purge_expired_found_data(db: Session, retention_days: int | None = None) -> dict:
    """Delete photo files + embeddings for expired terminal reports."""
    days = retention_days if retention_days is not None else settings.found_data_retention_days
    # SQLite stores naive datetimes — compare with a naive UTC cutoff
    cutoff = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=days)

    reports = db.scalars(
        select(FoundPersonReport).where(
            FoundPersonReport.status.in_(TERMINAL_STATUSES),
            FoundPersonReport.created_at < cutoff,
        )
    ).all()

    photos_deleted = embeddings_deleted = 0
    for report in reports:
        if report.photo_path:
            try:
                os.remove(resolve_upload_path(report.photo_path))
                photos_deleted += 1
            except OSError:
                pass
            report.photo_path = None
        embs = db.scalars(
            select(FaceEmbedding).where(FaceEmbedding.found_report_id == report.id)
        ).all()
        for e in embs:
            db.delete(e)
            embeddings_deleted += 1
    db.commit()
    return {
        "retention_days": days,
        "reports_purged": len(reports),
        "photos_deleted": photos_deleted,
        "embeddings_deleted": embeddings_deleted,
    }
