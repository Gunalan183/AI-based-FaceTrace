"""False match history + feedback analysis endpoints."""
import json
from collections import Counter

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import extract, func, select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, log_activity, require_role
from app.database.db import get_db
from app.models import (
    FalseMatchHistory, Feedback, FamilyProfile, FamilyVerification,
    MatchResult, MatchStatus, MissingPerson, Role, User,
)
from app.schemas import FalseMatchOut, FeedbackCreate, GroundTruthRequest
from app.services.false_match_service import (
    compute_performance_metrics, similarity_distribution,
)

router = APIRouter()
admin_only = require_role(Role.admin)


@router.get("", response_model=list[FalseMatchOut])
def list_false_matches(user: User = Depends(admin_only), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(FalseMatchHistory).order_by(FalseMatchHistory.created_at.desc())
    ).all()
    out = []
    for r in rows:
        item = FalseMatchOut.model_validate(r)
        match = db.get(MatchResult, r.match_id)
        item.match_ref = match.match_id if match else None
        out.append(item)
    return out


@router.get("/analytics")
def false_match_analytics(user: User = Depends(admin_only), db: Session = Depends(get_db)):
    total = db.scalar(select(func.count(MatchResult.id))) or 0
    approved = db.scalar(
        select(func.count(MatchResult.id)).where(MatchResult.status == MatchStatus.approved)
    ) or 0
    rejected = db.scalar(
        select(func.count(MatchResult.id)).where(MatchResult.status == MatchStatus.rejected)
    ) or 0
    pending = db.scalar(
        select(func.count(MatchResult.id)).where(
            MatchResult.status.in_([MatchStatus.potential_match, MatchStatus.pending_verification, MatchStatus.under_review])
        )
    ) or 0

    reasons = db.execute(
        select(Feedback.reason, func.count(Feedback.id)).group_by(Feedback.reason)
    ).all()
    quality_counter: Counter = Counter()
    for w in db.scalars(select(MatchResult.quality_warnings)).all():
        if w:
            for item in json.loads(w):
                quality_counter[item] += 1

    # Monthly matching activity (matches created per month)
    monthly = db.execute(
        select(
            extract("year", MatchResult.created_at).label("y"),
            extract("month", MatchResult.created_at).label("m"),
            func.count(MatchResult.id),
        ).group_by("y", "m").order_by("y", "m")
    ).all()

    # Monthly approval/rejection trend (by verification decision time)
    decided = db.execute(
        select(
            extract("year", FamilyVerification.decided_at).label("y"),
            extract("month", FamilyVerification.decided_at).label("m"),
            FamilyVerification.decision,
            func.count(FamilyVerification.id),
        )
        .where(FamilyVerification.decided_at.is_not(None))
        .group_by("y", "m", FamilyVerification.decision)
        .order_by("y", "m")
    ).all()
    trend_map: dict[str, dict] = {}
    for y, m, decision, c in decided:
        key = f"{int(y)}-{int(m):02d}"
        trend_map.setdefault(key, {"month": key, "approved": 0, "rejected": 0})
        trend_map[key]["approved" if decision == "approved" else "rejected"] += c

    return {
        "total_potential_matches": total,
        "approved_matches": approved,
        "rejected_candidates": rejected,
        "pending_verification": pending,
        "rejection_reason_distribution": {r: c for r, c in reasons},
        "image_quality_issues": dict(quality_counter),
        "monthly_matching_trend": [{"month": f"{int(y)}-{int(m):02d}", "matches": c} for y, m, c in monthly],
        "monthly_decision_trend": list(trend_map.values()),
        "similarity_distribution": similarity_distribution(db),
        "performance_metrics": compute_performance_metrics(db),
        "ground_truth_labelled": db.scalar(
            select(func.count(MatchResult.id)).where(MatchResult.ground_truth.is_not(None))
        ) or 0,
    }


@router.post("/{match_id}/ground-truth")
def set_ground_truth(
    match_id: int,
    body: GroundTruthRequest,
    user: User = Depends(admin_only),
    db: Session = Depends(get_db),
):
    """Admin labels a match with independent ground truth for evaluation."""
    match = db.get(MatchResult, match_id)
    if match is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Match not found")
    match.ground_truth = body.label
    log_activity(db, user.id, f"Ground-truth label set to {body.label}", "MatchResult", match.match_id)
    db.commit()
    return {"status": "updated", "match_id": match.match_id, "ground_truth": body.label}


@router.post("/feedback", status_code=201)
def submit_feedback(body: FeedbackCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    match = db.get(MatchResult, body.match_id)
    if match is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Match not found")
    # Only the owning family or an admin may attach feedback
    if user.role != Role.admin:
        family = db.scalar(select(FamilyProfile).where(FamilyProfile.user_id == user.id))
        person = db.get(MissingPerson, match.missing_person_id)
        if person is None or person.family_id != family.id:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Not authorised for this match")
    fb = Feedback(match_id=body.match_id, reason=body.reason, comments=body.comments, submitted_by=user.id)
    db.add(fb)
    db.commit()
    return {"status": "recorded", "id": fb.id}
