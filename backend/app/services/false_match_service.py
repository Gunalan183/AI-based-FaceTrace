"""False match recording + feedback analysis helpers.

Important: a family-rejected match is recorded as a *rejected candidate*,
never auto-classified as a confirmed false positive. Ground-truth performance
metrics (TP/FP/TN/FN, precision, recall, F1, FAR, FRR) are computed ONLY over
matches an admin has independently labelled — family decisions alone are not
ground truth.
"""
import json
from collections import Counter

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import FalseMatchHistory, Feedback, MatchResult, MatchStatus, User

VALID_LABELS = {"genuine", "impostor"}


def record_candidate_rejection(
    db: Session,
    match: MatchResult,
    reason: str,
    comments: str | None,
    submitted_by: int,
) -> None:
    """Persist rejection feedback + false-match-history entry for a match."""
    db.add(Feedback(match_id=match.id, reason=reason, comments=comments, submitted_by=submitted_by))
    db.add(FalseMatchHistory(
        match_id=match.id,
        found_report_id=match.found_report_id,
        candidate_id=match.missing_person_id,
        similarity_score=match.similarity,
        verification_status="Rejected",
        rejection_reason=reason,
        image_quality=match.quality_warnings,
    ))


def compute_performance_metrics(db: Session) -> dict | None:
    """TP/FP/TN/FN + derived metrics over admin-labelled matches only.

    Prediction = family decision: approved -> predicted genuine,
    rejected -> predicted not-a-match. Pending/undecided excluded.
    Returns None when no ground-truth labels exist yet.
    """
    rows = db.scalars(
        select(MatchResult).where(MatchResult.ground_truth.is_not(None))
    ).all()
    labelled = [r for r in rows if r.ground_truth in VALID_LABELS]
    decided = [r for r in labelled if r.status in (MatchStatus.approved, MatchStatus.rejected)]
    if not decided:
        return None

    tp = fp = tn = fn = 0
    for r in decided:
        predicted_positive = r.status == MatchStatus.approved
        actual_positive = r.ground_truth == "genuine"
        if predicted_positive and actual_positive:
            tp += 1
        elif predicted_positive and not actual_positive:
            fp += 1
        elif not predicted_positive and actual_positive:
            fn += 1
        else:
            tn += 1

    precision = tp / (tp + fp) if tp + fp else None
    recall = tp / (tp + fn) if tp + fn else None
    f1 = (2 * precision * recall / (precision + recall)
          if precision is not None and recall is not None and precision + recall else None)
    far = fp / (fp + tn) if fp + tn else None   # false acceptance rate
    frr = fn / (fn + tp) if fn + tp else None   # false rejection rate

    return {
        "labelled_decided": len(decided),
        "true_positives": tp,
        "false_positives": fp,
        "true_negatives": tn,
        "false_negatives": fn,
        "precision": round(precision, 4) if precision is not None else None,
        "recall": round(recall, 4) if recall is not None else None,
        "f1_score": round(f1, 4) if f1 is not None else None,
        "false_acceptance_rate": round(far, 4) if far is not None else None,
        "false_rejection_rate": round(frr, 4) if frr is not None else None,
    }


def similarity_distribution(db: Session, bins: int = 5) -> list[dict]:
    """Histogram of match similarity scores across configurable bins."""
    scores = [s for (s,) in db.execute(select(MatchResult.similarity)).all() if s is not None]
    if not scores:
        return []
    width = 1.0 / bins
    counts = [0] * bins
    for s in scores:
        idx = min(int(s / width), bins - 1)
        counts[idx] += 1
    return [
        {"range": f"{i * width:.1f}–{(i + 1) * width:.1f}", "count": counts[i]}
        for i in range(bins)
    ]
