"""Volunteer endpoints: profile + found-person reports."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, log_activity, require_role
from app.database.db import get_db
from app.models import FoundPersonReport, MatchStatus, Role, User, VolunteerProfile
from app.schemas import FoundReportCreate, FoundReportOut, ProfileUpdate
from app.services.image_service import media_type_for, resolve_upload_path, save_upload_file
from app.utils.ids import next_id

router = APIRouter()
volunteer_only = require_role(Role.volunteer)


def _volunteer_profile(db: Session, user: User) -> VolunteerProfile:
    profile = db.scalar(select(VolunteerProfile).where(VolunteerProfile.user_id == user.id))
    if profile is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Volunteer profile not found")
    if not profile.authorised:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Volunteer account not yet authorised")
    return profile


@router.get("/profile")
def get_profile(user: User = Depends(volunteer_only), db: Session = Depends(get_db)):
    profile = _volunteer_profile(db, user)
    return {
        "id": profile.id,
        "name": user.name,
        "email": user.email,
        "phone": user.phone,
        "organisation": profile.organisation,
        "authorised": profile.authorised,
        "status": user.status.value,
        "consent_at": user.consent_at,
        "consent_version": user.consent_version,
        "deletion_requested": user.deletion_requested,
        "created_at": user.created_at,
    }


@router.put("/profile")
def update_profile(body: ProfileUpdate, user: User = Depends(volunteer_only), db: Session = Depends(get_db)):
    profile = _volunteer_profile(db, user)
    if body.name:
        user.name = body.name
    if body.phone is not None:
        user.phone = body.phone
    if body.organisation is not None:
        profile.organisation = body.organisation
    db.commit()
    return {"status": "updated"}


@router.post("/found-reports", response_model=FoundReportOut, status_code=201)
def create_found_report(
    body: FoundReportCreate,
    user: User = Depends(volunteer_only),
    db: Session = Depends(get_db),
):
    profile = _volunteer_profile(db, user)
    report = FoundPersonReport(
        report_id=next_id(db, FoundPersonReport, FoundPersonReport.report_id, "FR"),
        found_location=body.found_location, found_date=body.found_date,
        description=body.description,
        volunteer_id=profile.id, status=MatchStatus.processing,
    )
    db.add(report)
    log_activity(db, user.id, "Uploaded found report", "FoundPersonReport", report.report_id)

    # Notify admins that a new volunteer report was received
    from app.services.notification_service import notify

    for admin_user in db.scalars(select(User).where(User.role == Role.admin)).all():
        notify(db, admin_user.id, "New volunteer report received",
               f"Volunteer {user.name} submitted found-person report {report.report_id}.",
               "system")
    db.commit()
    db.refresh(report)
    return report


@router.post("/found-reports/{report_id}/photo", response_model=FoundReportOut)
async def upload_report_photo(
    report_id: int,
    photo: UploadFile,
    user: User = Depends(volunteer_only),
    db: Session = Depends(get_db),
):
    profile = _volunteer_profile(db, user)
    report = db.get(FoundPersonReport, report_id)
    if report is None or report.volunteer_id != profile.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Report not found")
    report.photo_path = await save_upload_file(photo, "found")
    db.commit()
    db.refresh(report)

    try:
        from app.services.embedding_service import generate_embedding_for_photo

        emb_result = generate_embedding_for_photo(db, report.photo_path, found_report_id=report.id)
        log_activity(db, user.id,
                     f"Embedding {'generated' if emb_result['status'] == 'ok' else 'skipped: ' + str(emb_result.get('error'))}",
                     "FaceEmbedding", report.report_id)
        db.commit()

        # Auto-run matching once a usable embedding exists
        if emb_result["status"] == "ok":
            from app.api.matching import process_report

            process_report(report.id, user, db)
    except Exception as exc:
        db.rollback()
        log_activity(db, user.id, f"Embedding/matching error: {exc}", "FaceEmbedding", report.report_id)
        db.commit()
    return report


@router.get("/found-reports/{report_id}/photo")
def get_report_photo(
    report_id: int,
    user: User = Depends(volunteer_only),
    db: Session = Depends(get_db),
):
    """Serve the found-person photo to the owning volunteer only."""
    profile = _volunteer_profile(db, user)
    report = db.get(FoundPersonReport, report_id)
    if report is None or report.volunteer_id != profile.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Report not found")
    if not report.photo_path:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No photo on record")
    return FileResponse(resolve_upload_path(report.photo_path), media_type=media_type_for(report.photo_path))


@router.get("/found-reports", response_model=list[FoundReportOut])
def list_found_reports(user: User = Depends(volunteer_only), db: Session = Depends(get_db)):
    profile = _volunteer_profile(db, user)
    return db.scalars(
        select(FoundPersonReport)
        .where(FoundPersonReport.volunteer_id == profile.id)
        .order_by(FoundPersonReport.created_at.desc())
    ).all()
