"""Admin endpoints: dashboard stats, user/person/report/match management, logs."""
import csv
import io
import json
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy import extract, func, select
from sqlalchemy.orm import Session

from app.core.deps import log_activity, require_admin
from app.database.db import get_db
from app.models import (
    ActivityLog, FoundPersonReport, MatchResult, MatchStatus,
    MissingPerson, Notification, Role, User, UserStatus,
    FamilyProfile, VolunteerProfile,
)
from app.schemas import (
    ActivityLogOut, AdminDashboardOut, AdminUserOut, FoundReportOut,
    MatchResultOut, MissingPersonOut, NotificationOut,
)
from app.services.false_match_service import similarity_distribution

router = APIRouter()
admin = require_admin

PENDING_STATUSES = [
    MatchStatus.potential_match, MatchStatus.pending_verification, MatchStatus.under_review,
]


def _user_out(u: User) -> dict:
    d = AdminUserOut.model_validate(u).model_dump()
    d["status"] = u.status.value
    d["role"] = u.role.value
    return d


@router.get("/dashboard", response_model=AdminDashboardOut)
def dashboard(db: Session = Depends(get_db), user: User = Depends(admin)):
    families = db.scalar(select(func.count(User.id)).where(User.role == Role.family)) or 0
    volunteers = db.scalar(select(func.count(User.id)).where(User.role == Role.volunteer)) or 0
    persons = db.scalar(select(func.count(MissingPerson.id))) or 0
    reports = db.scalar(select(func.count(FoundPersonReport.id))) or 0
    matches = db.execute(select(MatchResult.status, func.count(MatchResult.id)).group_by(MatchResult.status)).all()
    counts = {s.value: c for s, c in matches}
    return AdminDashboardOut(
        total_families=families,
        total_volunteers=volunteers,
        total_missing_persons=persons,
        total_found_reports=reports,
        potential_matches=counts.get("Potential Match", 0) + counts.get("Pending Verification", 0) + counts.get("Under Review", 0) + counts.get("Processing", 0),
        approved_matches=counts.get("Approved", 0),
        rejected_matches=counts.get("Rejected", 0),
        pending_verification=counts.get("Pending Verification", 0) + counts.get("Under Review", 0),
    )


@router.get("/users")
def list_users(
    role: Role | None = Query(default=None),
    status_: UserStatus | None = Query(default=None, alias="status"),
    q: str | None = Query(default=None),
    skip: int = 0, limit: int = 50,
    db: Session = Depends(get_db), user: User = Depends(admin),
):
    stmt = select(User).order_by(User.created_at.desc()).offset(skip).limit(limit)
    if role:
        stmt = stmt.where(User.role == role)
    if status_:
        stmt = stmt.where(User.status == status_)
    if q:
        stmt = stmt.where((User.name.ilike(f"%{q}%")) | (User.email.ilike(f"%{q}%")))
    return [_user_out(u) for u in db.scalars(stmt).all()]


@router.post("/users/invite", status_code=201)
def invite_volunteer(body: dict, db: Session = Depends(get_db), user: User = Depends(admin)):
    """Invite a volunteer by email. Creates a pending volunteer account and
    issues an OTP; admin authorisation is still required before login."""
    import secrets as _secrets
    from datetime import datetime, timedelta, timezone

    from app.core.security import generate_otp, hash_password
    from app.models import VolunteerProfile
    from app.services.notification_service import notify

    email = str(body.get("email", "")).strip().lower()
    name = str(body.get("name", "")).strip()
    if not email or "@" not in email or not name:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "name and valid email are required")
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")

    new_user = User(
        name=name, email=email,
        password_hash=hash_password(_secrets.token_urlsafe(32)),  # unusable until reset
        role=Role.volunteer, status=UserStatus.pending,
    )
    db.add(new_user)
    db.flush()
    db.add(VolunteerProfile(user_id=new_user.id, authorised=False))
    otp, otp_hash = generate_otp()
    new_user.otp_hash = otp_hash
    new_user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    print(f"[DEV] Invite OTP for {email}: {otp}")
    notify(db, new_user.id, "Volunteer invitation", "You have been invited to FaceTrace as a volunteer.", "account")
    log_activity(db, user.id, "Invited volunteer", "User", email)
    db.commit()
    return {"status": "invited", "email": email, "user_id": new_user.id}


@router.patch("/users/{user_id}/status")
def set_user_status(user_id: int, status: UserStatus, db: Session = Depends(get_db), user: User = Depends(admin)):
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    target.status = status
    if target.role == Role.volunteer and status == UserStatus.active and target.volunteer_profile:
        target.volunteer_profile.authorised = True
    log_activity(db, user.id, f"Set user status to {status.value}", "User", str(user_id))
    if target.role == Role.volunteer and status == UserStatus.active:
        from app.services.notification_service import notify

        notify(db, target.id, "Volunteer account approved",
               "Your volunteer account has been authorised. You can now submit found-person reports.",
               "account")
    db.commit()
    return {"status": "updated", "user_id": user_id, "new_status": status.value}


def _date_filters(stmt, model, date_from: str | None, date_to: str | None):
    """Apply YYYY-MM-DD range filters on a datetime column."""
    if date_from:
        try:
            stmt = stmt.where(model.created_at >= datetime.fromisoformat(date_from))
        except ValueError:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "date_from must be YYYY-MM-DD")
    if date_to:
        try:
            stmt = stmt.where(model.created_at <= datetime.fromisoformat(date_to + "T23:59:59"))
        except ValueError:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "date_to must be YYYY-MM-DD")
    return stmt


@router.get("/missing-persons", response_model=list[MissingPersonOut])
def list_missing_persons(
    q: str | None = Query(default=None),
    status_: str | None = Query(default=None, alias="status"),
    date_from: str | None = None, date_to: str | None = None,
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db), user: User = Depends(admin),
):
    stmt = select(MissingPerson).order_by(MissingPerson.created_at.desc())
    if q:
        stmt = stmt.where(
            (MissingPerson.full_name.ilike(f"%{q}%"))
            | (MissingPerson.person_id.ilike(f"%{q}%"))
            | (MissingPerson.last_seen_location.ilike(f"%{q}%"))
        )
    if status_:
        stmt = stmt.where(MissingPerson.status == status_)
    stmt = _date_filters(stmt, MissingPerson, date_from, date_to)
    return db.scalars(stmt.offset(skip).limit(limit)).all()


@router.get("/found-reports", response_model=list[FoundReportOut])
def list_found_reports(
    q: str | None = Query(default=None),
    status_: MatchStatus | None = Query(default=None, alias="status"),
    date_from: str | None = None, date_to: str | None = None,
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db), user: User = Depends(admin),
):
    stmt = select(FoundPersonReport).order_by(FoundPersonReport.created_at.desc())
    if q:
        stmt = stmt.where(
            (FoundPersonReport.report_id.ilike(f"%{q}%"))
            | (FoundPersonReport.found_location.ilike(f"%{q}%"))
        )
    if status_:
        stmt = stmt.where(FoundPersonReport.status == status_)
    stmt = _date_filters(stmt, FoundPersonReport, date_from, date_to)
    return db.scalars(stmt.offset(skip).limit(limit)).all()


@router.get("/matches", response_model=list[MatchResultOut])
def list_matches(
    q: str | None = Query(default=None),
    status_: MatchStatus | None = Query(default=None, alias="status"),
    date_from: str | None = None, date_to: str | None = None,
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db), user: User = Depends(admin),
):
    stmt = select(MatchResult).order_by(MatchResult.created_at.desc())
    if q:
        stmt = stmt.join(MissingPerson, MatchResult.missing_person_id == MissingPerson.id).where(
            (MatchResult.match_id.ilike(f"%{q}%")) | (MissingPerson.full_name.ilike(f"%{q}%"))
        )
    if status_:
        stmt = stmt.where(MatchResult.status == status_)
    stmt = _date_filters(stmt, MatchResult, date_from, date_to)
    rows = db.scalars(stmt.offset(skip).limit(limit)).all()
    out = []
    for r in rows:
        item = MatchResultOut.model_validate(r)
        item.missing_person_name = r.missing_person.full_name
        item.found_location = r.found_report.found_location
        item.found_date = r.found_report.found_date
        item.report_ref = r.found_report.report_id
        item.quality_warnings = json.loads(r.quality_warnings) if r.quality_warnings else []
        out.append(item)
    return out


@router.get("/analytics")
def analytics(db: Session = Depends(get_db), user: User = Depends(admin)):
    """Full admin analytics: every figure comes from real DB records."""
    def monthly(model, col=None):
        c = col or model.created_at
        rows = db.execute(
            select(
                extract("year", c).label("y"), extract("month", c).label("m"),
                func.count(model.id),
            ).group_by("y", "m").order_by("y", "m")
        ).all()
        return [{"month": f"{int(y)}-{int(m):02d}", "count": c_} for y, m, c_ in rows]

    monthly_persons = monthly(MissingPerson)
    monthly_reports = monthly(FoundPersonReport)
    monthly_matches = monthly(MatchResult)

    # Decision trend by family-verification decided_at
    from app.models import FamilyVerification

    decided = db.execute(
        select(
            extract("year", FamilyVerification.decided_at).label("y"),
            extract("month", FamilyVerification.decided_at).label("m"),
            FamilyVerification.decision, func.count(FamilyVerification.id),
        ).where(FamilyVerification.decided_at.is_not(None))
        .group_by("y", "m", FamilyVerification.decision).order_by("y", "m")
    ).all()
    trend_map: dict[str, dict] = {}
    for y, m, decision, c in decided:
        key = f"{int(y)}-{int(m):02d}"
        trend_map.setdefault(key, {"month": key, "approved": 0, "rejected": 0})
        trend_map[key]["approved" if decision == "approved" else "rejected"] += c

    # Feedback reason + image-quality distributions
    from app.models import Feedback
    from collections import Counter

    reasons = db.execute(
        select(Feedback.reason, func.count(Feedback.id)).group_by(Feedback.reason)
    ).all()
    quality_counter: Counter = Counter()
    for w in db.scalars(select(MatchResult.quality_warnings)).all():
        if w:
            for item in json.loads(w):
                quality_counter[item] += 1

    status_counts = dict(
        db.execute(select(MatchResult.status, func.count(MatchResult.id)).group_by(MatchResult.status)).all()
    )
    return {
        "monthly_missing_persons": monthly_persons,
        "monthly_found_reports": monthly_reports,
        "monthly_matches": monthly_matches,
        "monthly_decisions": list(trend_map.values()),
        "match_status_distribution": {k.value: v for k, v in status_counts.items()},
        "rejection_reason_distribution": {r: c for r, c in reasons},
        "image_quality_issues": dict(quality_counter),
        "similarity_distribution": similarity_distribution(db),
    }


@router.post("/notifications/broadcast", status_code=201)
def broadcast_notification(body: dict, db: Session = Depends(get_db), user: User = Depends(admin)):
    """Send an in-app notification (+email) to an audience of users."""
    from app.services.notification_service import notify

    title = str(body.get("title", "")).strip()
    message = str(body.get("message", "")).strip()
    audience = str(body.get("audience", "all"))
    if not title or not message:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "title and message are required")

    stmt = select(User)
    if audience == "families":
        stmt = stmt.where(User.role == Role.family)
    elif audience == "volunteers":
        stmt = stmt.where(User.role == Role.volunteer)
    elif audience == "pending_volunteers":
        stmt = stmt.where(User.role == Role.volunteer, User.status == UserStatus.pending)
    elif audience != "all":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "unknown audience")

    recipients = db.scalars(stmt.limit(5000)).all()
    for u in recipients:
        notify(db, u.id, title, message, "system")
    log_activity(db, user.id, f"Broadcast notification to {audience}", "Notification", title)
    db.commit()
    return {"status": "sent", "recipients": len(recipients)}


_CSV_DATASETS = {
    "users": (User, ["id", "name", "email", "phone", "role", "status", "created_at"]),
    "missing-persons": (MissingPerson, ["person_id", "full_name", "age", "gender", "last_seen_location", "missing_date", "status", "created_at"]),
    "found-reports": (FoundPersonReport, ["report_id", "found_location", "found_date", "status", "created_at"]),
    "matches": (MatchResult, ["match_id", "missing_person_id", "found_report_id", "similarity", "euclidean_distance", "status", "model_version", "threshold", "created_at"]),
    "activity-logs": (ActivityLog, ["id", "user_id", "action", "entity", "entity_id", "ip_address", "created_at"]),
}


@router.get("/export/{dataset}")
def export_csv(dataset: str, db: Session = Depends(get_db), user: User = Depends(admin)):
    """Export a dataset as CSV (real DB records only)."""
    if dataset not in _CSV_DATASETS:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Unknown dataset. Choose from: {', '.join(_CSV_DATASETS)}")
    model, fields = _CSV_DATASETS[dataset]
    rows = db.scalars(select(model).order_by(model.created_at.desc()).limit(10000)).all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(fields)
    for r in rows:
        writer.writerow([getattr(r, f, None) for f in fields])
    log_activity(db, user.id, f"Exported {dataset} CSV", "Export", dataset)
    db.commit()
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="facetrace-{dataset}.csv"'},
    )


@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db), user: User = Depends(admin)):
    """Permanently delete a user account and owned data.

    Refuses (409) when the user has match/verification history — those
    records must be retained for audit; suspend instead.
    """
    import os

    from app.models import (
        FaceEmbedding, FamilyProfile, FamilyVerification, Feedback,
        FoundPersonReport, MatchResult, MissingPerson, Notification,
        RefreshToken, VolunteerProfile,
    )
    from app.services.image_service import resolve_upload_path

    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    if target.id == user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot delete your own account")

    has_history = db.scalar(
        select(func.count(MatchResult.id))
        .join(MissingPerson, MatchResult.missing_person_id == MissingPerson.id)
        .join(FamilyProfile, MissingPerson.family_id == FamilyProfile.id)
        .where(FamilyProfile.user_id == target.id)
    ) or 0
    if target.volunteer_profile:
        has_history += db.scalar(
            select(func.count(MatchResult.id))
            .join(FoundPersonReport, MatchResult.found_report_id == FoundPersonReport.id)
            .where(FoundPersonReport.volunteer_id == target.volunteer_profile.id)
        ) or 0
    if has_history:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "User has match/verification history — records must be retained. Suspend the account instead.",
        )

    # Delete owned photos + embeddings
    for person in db.scalars(
        select(MissingPerson).join(FamilyProfile).where(FamilyProfile.user_id == target.id)
    ).all():
        for e in db.scalars(select(FaceEmbedding).where(FaceEmbedding.missing_person_id == person.id)).all():
            db.delete(e)
        if person.photo_path:
            try:
                os.remove(resolve_upload_path(person.photo_path))
            except OSError:
                pass
        for m in db.scalars(select(MatchResult).where(MatchResult.missing_person_id == person.id)).all():
            db.delete(m)
        db.delete(person)
    if target.volunteer_profile:
        for report in db.scalars(
            select(FoundPersonReport).where(FoundPersonReport.volunteer_id == target.volunteer_profile.id)
        ).all():
            for e in db.scalars(select(FaceEmbedding).where(FaceEmbedding.found_report_id == report.id)).all():
                db.delete(e)
            if report.photo_path:
                try:
                    os.remove(resolve_upload_path(report.photo_path))
                except OSError:
                    pass
            for m in db.scalars(select(MatchResult).where(MatchResult.found_report_id == report.id)).all():
                db.delete(m)
            db.delete(report)
        db.delete(target.volunteer_profile)
    if target.family_profile:
        db.delete(target.family_profile)
    for n in db.scalars(select(Notification).where(Notification.user_id == target.id)).all():
        db.delete(n)
    for t in db.scalars(select(RefreshToken).where(RefreshToken.user_id == target.id)).all():
        db.delete(t)
    email = target.email
    db.delete(target)
    log_activity(db, user.id, "Deleted user account", "User", email)
    db.commit()
    return {"status": "deleted", "email": email}


@router.get("/system-settings")
def system_settings(user: User = Depends(admin)):
    """Non-secret runtime configuration for the admin UI. Secrets are never exposed."""
    from app.core.config import settings
    from app.services.email_service import smtp_configured

    return {
        "app_env": settings.app_env,
        "match_threshold": settings.match_threshold,
        "match_top_k": settings.match_top_k,
        "max_upload_size_mb": settings.max_upload_size_mb,
        "found_data_retention_days": settings.found_data_retention_days,
        "smtp_enabled": smtp_configured(),
        "cors_origins": settings.cors_origin_list,
    }


@router.post("/retention/purge")
def retention_purge(db: Session = Depends(get_db), user: User = Depends(admin)):
    """Run the retention policy: purge found-person images + embeddings
    for terminal reports older than the configured retention period."""
    from app.services.retention_service import purge_expired_found_data

    result = purge_expired_found_data(db)
    log_activity(db, user.id, "Ran retention purge", "Retention", str(result["reports_purged"]))
    db.commit()
    return result


@router.get("/activity-logs", response_model=list[ActivityLogOut])
def activity_logs(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), user: User = Depends(admin)):
    return db.scalars(select(ActivityLog).order_by(ActivityLog.created_at.desc()).offset(skip).limit(limit)).all()


@router.get("/notifications", response_model=list[NotificationOut])
def notifications(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), user: User = Depends(admin)):
    return db.scalars(select(Notification).order_by(Notification.created_at.desc()).offset(skip).limit(limit)).all()
