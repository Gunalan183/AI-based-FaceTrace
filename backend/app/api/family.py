"""Family endpoints: profile + missing-person CRUD (owner-scoped)."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, log_activity, require_role
from app.database.db import get_db
from app.models import FamilyProfile, MissingPerson, Role, User
from app.schemas import (
    MissingPersonCreate, MissingPersonOut, MissingPersonUpdate,
    ProfileUpdate,
)
from app.services.image_service import media_type_for, resolve_upload_path, save_upload_file
from app.utils.ids import next_id


def _safe_path(rel: str) -> str:
    return resolve_upload_path(rel)


def _media_type(rel: str) -> str:
    return media_type_for(rel)

router = APIRouter()
family_only = require_role(Role.family)


def _family_profile(db: Session, user: User) -> FamilyProfile:
    profile = db.scalar(select(FamilyProfile).where(FamilyProfile.user_id == user.id))
    if profile is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Family profile not found")
    return profile


def _get_person(db: Session, person_id: int, family: FamilyProfile) -> MissingPerson:
    person = db.get(MissingPerson, person_id)
    if person is None or person.family_id != family.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Missing person not found")
    return person


@router.get("/profile")
def get_profile(user: User = Depends(family_only), db: Session = Depends(get_db)):
    profile = _family_profile(db, user)
    return {
        "id": profile.id,
        "name": user.name,
        "email": user.email,
        "phone": user.phone,
        "address": profile.address,
        "status": user.status.value,
        "consent_at": user.consent_at,
        "consent_version": user.consent_version,
        "deletion_requested": user.deletion_requested,
        "created_at": user.created_at,
    }


@router.put("/profile")
def update_profile(body: ProfileUpdate, user: User = Depends(family_only), db: Session = Depends(get_db)):
    profile = _family_profile(db, user)
    if body.name:
        user.name = body.name
    if body.phone is not None:
        user.phone = body.phone
    if body.address is not None:
        profile.address = body.address
    db.commit()
    return {"status": "updated"}


@router.post("/missing-persons", response_model=MissingPersonOut, status_code=201)
def create_missing_person(
    body: MissingPersonCreate,
    user: User = Depends(family_only),
    db: Session = Depends(get_db),
):
    family = _family_profile(db, user)
    person = MissingPerson(
        person_id=next_id(db, MissingPerson, MissingPerson.person_id, "MP"),
        full_name=body.full_name, age=body.age, gender=body.gender,
        last_seen_location=body.last_seen_location, missing_date=body.missing_date,
        height=body.height, identifying_marks=body.identifying_marks,
        description=body.description, contact_info=body.contact_info,
        family_id=family.id,
    )
    db.add(person)
    log_activity(db, user.id, "Registered missing person", "MissingPerson", person.person_id)
    db.commit()
    db.refresh(person)
    return person


@router.get("/missing-persons", response_model=list[MissingPersonOut])
def list_missing_persons(user: User = Depends(family_only), db: Session = Depends(get_db)):
    family = _family_profile(db, user)
    return db.scalars(
        select(MissingPerson).where(MissingPerson.family_id == family.id).order_by(MissingPerson.created_at.desc())
    ).all()


@router.get("/missing-persons/{person_id}", response_model=MissingPersonOut)
def get_missing_person(person_id: int, user: User = Depends(family_only), db: Session = Depends(get_db)):
    return _get_person(db, person_id, _family_profile(db, user))


@router.put("/missing-persons/{person_id}", response_model=MissingPersonOut)
def update_missing_person(
    person_id: int, body: MissingPersonUpdate,
    user: User = Depends(family_only), db: Session = Depends(get_db),
):
    person = _get_person(db, person_id, _family_profile(db, user))
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(person, field, value)
    log_activity(db, user.id, "Updated missing person", "MissingPerson", person.person_id)
    db.commit()
    db.refresh(person)
    return person


@router.delete("/missing-persons/{person_id}", status_code=204)
def delete_missing_person(person_id: int, user: User = Depends(family_only), db: Session = Depends(get_db)):
    person = _get_person(db, person_id, _family_profile(db, user))
    log_activity(db, user.id, "Deleted missing person", "MissingPerson", person.person_id)
    db.delete(person)
    db.commit()


@router.post("/missing-persons/{person_id}/photo", response_model=MissingPersonOut)
async def upload_missing_person_photo(
    person_id: int,
    photo: UploadFile,
    user: User = Depends(family_only),
    db: Session = Depends(get_db),
):
    person = _get_person(db, person_id, _family_profile(db, user))
    person.photo_path = await save_upload_file(photo, "missing")
    log_activity(db, user.id, "Uploaded missing-person photo", "MissingPerson", person.person_id)
    db.commit()
    db.refresh(person)

    # Generate facial embedding (MTCNN + FaceNet). Failure is logged, never faked.
    try:
        from app.services.embedding_service import generate_embedding_for_photo

        emb_result = generate_embedding_for_photo(db, person.photo_path, missing_person_id=person.id)
        log_activity(db, user.id,
                     f"Embedding {'generated' if emb_result['status'] == 'ok' else 'skipped: ' + str(emb_result.get('error'))}",
                     "FaceEmbedding", person.person_id)
        db.commit()
    except Exception as exc:
        db.rollback()
        log_activity(db, user.id, f"Embedding generation error: {exc}", "FaceEmbedding", person.person_id)
        db.commit()
    return person


@router.get("/missing-persons/{person_id}/photo")
def get_missing_person_photo(
    person_id: int,
    user: User = Depends(family_only),
    db: Session = Depends(get_db),
):
    """Serve the photo to the owning family only — never a public URL."""
    person = _get_person(db, person_id, _family_profile(db, user))
    if not person.photo_path:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No photo on record")
    return FileResponse(_safe_path(person.photo_path), media_type=_media_type(person.photo_path))
