"""Family verification: approve / reject potential matches."""
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, log_activity, require_role
from app.database.db import get_db
from app.models import (
    FamilyProfile, FamilyVerification, MatchResult, MatchStatus, MissingPerson, Role, User,
)
from app.schemas import RejectRequest, VerificationOut
from app.services.image_service import media_type_for, resolve_upload_path
from app.services.notification_service import notify

router = APIRouter()
family_only = require_role(Role.family)

DECIDABLE = {MatchStatus.potential_match, MatchStatus.pending_verification, MatchStatus.under_review}


class VolunteerInfoOut(BaseModel):
    """Volunteer contact/coordination fields released to the family after approval."""

    match_id: str
    report_id: str
    volunteer_name: str
    volunteer_phone: str | None = None
    volunteer_email: str | None = None
    organisation: str | None = None
    found_location: str
    found_date: str
    approved_at: datetime | None = None


class ReleasedInfoOut(BaseModel):
    """Only the explicitly permitted contact/coordination fields are released."""

    match_id: str
    candidate_name: str
    contact_info: str
    last_seen_location: str
    missing_date: str
    family_name: str | None = None
    family_phone: str | None = None
    family_address: str | None = None
    approved_at: datetime | None


def _family_match(db: Session, match_id: int, user: User) -> MatchResult:
    result = db.get(MatchResult, match_id)
    if result is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Match not found")
    family = db.scalar(select(FamilyProfile).where(FamilyProfile.user_id == user.id))
    person = db.get(MissingPerson, result.missing_person_id)
    if person is None or person.family_id != family.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Not your match record")
    return result


def _get_or_create_verification(db: Session, match: MatchResult) -> FamilyVerification:
    v = db.scalar(select(FamilyVerification).where(FamilyVerification.match_id == match.id))
    if v is None:
        v = FamilyVerification(match_id=match.id)
        db.add(v)
    return v


@router.get("/{match_id}/found-photo")
def get_found_photo(match_id: int, user: User = Depends(family_only), db: Session = Depends(get_db)):
    """Owning family may view the found-person photo while reviewing a match."""
    match = _family_match(db, match_id, user)
    path = match.found_report.photo_path
    if not path:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No photo on record")
    return FileResponse(resolve_upload_path(path), media_type=media_type_for(path))


@router.post("/{match_id}/approve", response_model=VerificationOut)
def approve_match(match_id: int, user: User = Depends(family_only), db: Session = Depends(get_db)):
    match = _family_match(db, match_id, user)
    if match.status not in DECIDABLE:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Match already {match.status.value.lower()}")

    now = datetime.now(timezone.utc)
    match.status = MatchStatus.approved
    v = _get_or_create_verification(db, match)
    v.decision = "approved"
    v.decided_at = now
    v.info_released_at = now  # controlled release gate recorded

    report = match.found_report
    volunteer_user_id = report.volunteer.user_id
    notify(db, volunteer_user_id, "Match approved",
           f"The family approved candidate {match.match_id}. Permitted contact details are now available.",
           "verification")
    log_activity(db, user.id, "Approved match", "MatchResult", match.match_id)
    db.commit()
    db.refresh(v)
    return v


@router.post("/{match_id}/reject", response_model=VerificationOut)
def reject_match(match_id: int, body: RejectRequest, user: User = Depends(family_only), db: Session = Depends(get_db)):
    match = _family_match(db, match_id, user)
    if match.status not in DECIDABLE:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Match already {match.status.value.lower()}")

    now = datetime.now(timezone.utc)
    match.status = MatchStatus.rejected
    v = _get_or_create_verification(db, match)
    v.decision = "rejected"
    v.decided_at = now

    # Feedback + false-match history (rejected candidate, not auto "false positive")
    from app.services.false_match_service import record_candidate_rejection

    record_candidate_rejection(db, match, body.reason, body.comments, user.id)
    volunteer_user_id = match.found_report.volunteer.user_id
    notify(db, volunteer_user_id, "Match rejected",
           f"The family rejected candidate {match.match_id}. Reason recorded for analysis.",
           "verification")
    log_activity(db, user.id, "Rejected match", "MatchResult", match.match_id)
    db.commit()
    db.refresh(v)
    return v


@router.get("/{match_id}/volunteer-info", response_model=VolunteerInfoOut)
def volunteer_info(
    match_id: int,
    user: User = Depends(family_only),
    db: Session = Depends(get_db),
):
    """Owning family may view the reporting volunteer's contact details —
    only after the family approved the match. Access is audit-logged."""
    match = _family_match(db, match_id, user)
    v = db.scalar(select(FamilyVerification).where(FamilyVerification.match_id == match.id))
    if match.status != MatchStatus.approved or v is None or v.info_released_at is None:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Volunteer details are released only after match approval.",
        )

    report = match.found_report
    vol_user = report.volunteer.user
    log_activity(db, user.id, "Accessed volunteer contact info", "MatchResult", match.match_id)
    db.commit()
    return VolunteerInfoOut(
        match_id=match.match_id,
        report_id=report.report_id,
        volunteer_name=vol_user.name,
        volunteer_phone=vol_user.phone,
        volunteer_email=vol_user.email,
        organisation=report.volunteer.organisation,
        found_location=report.found_location,
        found_date=report.found_date,
        approved_at=v.info_released_at,
    )


@router.get("/{match_id}/released-info", response_model=ReleasedInfoOut)
def released_info(
    match_id: int,
    user: User = Depends(require_role(Role.volunteer, Role.admin)),
    db: Session = Depends(get_db),
):
    """Volunteer (report owner) or admin may view released contact info —
    only after the family approved the match. Every access is audit-logged."""
    match = db.get(MatchResult, match_id)
    if match is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Match not found")
    if user.role == Role.volunteer and match.found_report.volunteer.user_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Not your report")

    v = db.scalar(select(FamilyVerification).where(FamilyVerification.match_id == match.id))
    if match.status != MatchStatus.approved or v is None or v.info_released_at is None:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Contact information is released only after family approval.",
        )

    person = db.get(MissingPerson, match.missing_person_id)
    family_user = person.family.user if person and person.family else None
    log_activity(db, user.id, "Accessed released match info", "MatchResult", match.match_id)
    db.commit()
    return ReleasedInfoOut(
        match_id=match.match_id,
        candidate_name=person.full_name,
        contact_info=person.contact_info,
        last_seen_location=person.last_seen_location,
        missing_date=person.missing_date,
        family_name=family_user.name if family_user else None,
        family_phone=family_user.phone if family_user else None,
        family_address=person.family.address if person and person.family else None,
        approved_at=v.info_released_at,
    )
