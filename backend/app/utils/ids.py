"""Generate human-readable unique IDs: MP-2026-0001, FR-2026-0101, M-2026-0001."""
from datetime import datetime, timezone


def next_id(db, model, column, prefix: str) -> str:
    year = datetime.now(timezone.utc).year
    prefix_full = f"{prefix}-{year}-"
    from sqlalchemy import func, select

    # Sessions run with autoflush=False — flush pending inserts first so
    # max() sees IDs already generated earlier in this transaction
    # (e.g. multiple match candidates in one process_report call).
    db.flush()
    last = db.scalar(
        select(func.max(column)).where(column.like(f"{prefix_full}%"))
    )
    seq = int(last.rsplit("-", 1)[1]) + 1 if last else 1
    return f"{prefix_full}{seq:04d}"
