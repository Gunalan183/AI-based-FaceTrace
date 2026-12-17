"""Matching endpoints.

POST /matching/process/{report_id} runs the real pipeline: retrieve the
found-report embedding, compare against all valid missing-person embeddings
(cosine similarity + Euclidean distance), apply the configured threshold,
rank candidates, and persist MatchResult rows. Similarity scores are never
treated as identity — results stay "Pending Verification" for the family.
"""
import json

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user, require_role
from app.database.db import get_db
from app.ml.face_embedding import MODEL_VERSION
from app.ml.face_matching import (
    cosine_similarity, euclidean_distance, rank_candidates, to_vector,
)
from app.models import (
    FaceEmbedding, FoundPersonReport, MatchResult, MatchStatus,
    MissingPerson, Role, User,
)
from app.schemas import MatchResultOut, ProcessMatchResponse
from app.services.notification_service import notify
from app.utils.ids import next_id

router = APIRouter()


def _report_for_user(db: Session, report_id: int, user: User) -> FoundPersonReport:
    report = db.get(FoundPersonReport, report_id)
    if report is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Report not found")
    if user.role == Role.volunteer:
        if report.volunteer.user_id != user.id:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Not your report")
    elif user.role == Role.family:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Families cannot process reports")
    return report


def _embedding_row(db: Session, report_id: int) -> FaceEmbedding | None:
    return db.scalar(
        select(FaceEmbedding)
        .where(FaceEmbedding.found_report_id == report_id)
        .order_by(FaceEmbedding.id.desc())
    )


def _report_warnings(emb: FaceEmbedding | None) -> list[str]:
    if emb is None or not emb.quality_warnings:
        return []
    try:
        return json.loads(emb.quality_warnings)
    except (ValueError, TypeError):
        return []


@router.post("/process/{report_id}", response_model=ProcessMatchResponse)
def process_report(
    report_id: int,
    user: User = Depends(require_role(Role.volunteer, Role.admin)),
    db: Session = Depends(get_db),
):
    report = _report_for_user(db, report_id, user)
    emb_row = _embedding_row(db, report_id)
    query_vec = to_vector(emb_row.embedding) if emb_row else None
    if emb_row is None or query_vec is None:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "No valid facial embedding for this report — a clear, single-face photo is required (Phases 6–7).",
        )

    # Compare against every valid missing-person embedding; keep the best
    # (highest-similarity) embedding per person so re-uploads don't duplicate.
    best: dict[int, tuple[float, float | None]] = {}
    warnings_by_person: dict[int, list[str]] = {}
    for emb in db.scalars(
        select(FaceEmbedding).where(FaceEmbedding.missing_person_id.is_not(None))
    ).all():
        vec = to_vector(emb.embedding)
        if vec is None:
            continue  # skip corrupt/wrong-dim embeddings
        sim = cosine_similarity(query_vec, vec)
        dist = euclidean_distance(query_vec, vec)
        pid = emb.missing_person_id
        if pid not in best or sim > best[pid][0]:
            best[pid] = (sim, dist)
            warnings_by_person[pid] = _report_warnings(emb)

    ranked = rank_candidates(
        [(pid, sim) for pid, (sim, _) in best.items()],
        threshold=settings.match_threshold,
        top_k=settings.match_top_k,
    )
    ranked.sort(key=lambda x: x[1], reverse=True)

    created = 0
    notified_families: set[int] = set()
    for missing_person_id, sim in ranked:
        exists = db.scalar(
            select(MatchResult).where(
                MatchResult.found_report_id == report_id,
                MatchResult.missing_person_id == missing_person_id,
            )
        )
        if exists:
            continue
        dist = best[missing_person_id][1]
        warnings = sorted(set(_report_warnings(emb_row) + warnings_by_person.get(missing_person_id, [])))
        result = MatchResult(
            match_id=next_id(db, MatchResult, MatchResult.match_id, "M"),
            missing_person_id=missing_person_id,
            found_report_id=report_id,
            similarity=round(sim, 6),
            euclidean_distance=round(dist, 6) if dist is not None else None,
            status=MatchStatus.pending_verification,
            quality_warnings=json.dumps(warnings),
            model_version=MODEL_VERSION,
            threshold=settings.match_threshold,
        )
        db.add(result)
        created += 1
        person = db.get(MissingPerson, missing_person_id)
        if person is not None and person.family is not None:
            notified_families.add(person.family.user_id)

    # Notify each affected family that verification is required
    for family_user_id in notified_families:
        notify(
            db, family_user_id,
            "New potential match found",
            f"AI matching found {created} potential match(es) for your missing-person report(s). "
            "Please review the candidate photos — a similarity score is not a confirmed identity.",
            "match",
        )

    existing = db.scalar(
        select(MatchResult.id).where(MatchResult.found_report_id == report_id).limit(1)
    )
    if created == 0:
        if existing is not None:
            # Re-run: candidates already recorded — keep status, don't downgrade.
            db.commit()
            return ProcessMatchResponse(
                report_id=report_id,
                status=report.status.value,
                candidates_found=0,
                message="Matching already processed — existing candidate results retained.",
            )
        report.status = MatchStatus.no_match
    else:
        report.status = MatchStatus.pending_verification
    db.commit()
    return ProcessMatchResponse(
        report_id=report_id,
        status=report.status.value,
        candidates_found=created,
        message=(
            f"{created} potential match(es) created for family verification."
            if created
            else "No missing person cleared the similarity threshold — no potential matches."
        ),
    )


@router.get("/results/{report_id}", response_model=list[MatchResultOut])
def report_results(
    report_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _report_for_user(db, report_id, user)
    results = db.scalars(
        select(MatchResult)
        .where(MatchResult.found_report_id == report_id)
        .order_by(MatchResult.similarity.desc())
    ).all()
    out = []
    for r in results:
        item = MatchResultOut.model_validate(r)
        item.missing_person_name = r.missing_person.full_name if user.role != Role.volunteer else "Restricted"
        item.found_location = r.found_report.found_location
        item.found_date = r.found_report.found_date
        item.report_ref = r.found_report.report_id
        if r.quality_warnings:
            try:
                item.quality_warnings = json.loads(r.quality_warnings)
            except (ValueError, TypeError):
                item.quality_warnings = []
        out.append(item)
    return out


@router.get("/results", response_model=list[MatchResultOut])
def all_results(
    user: User = Depends(require_role(Role.family, Role.volunteer, Role.admin)),
    db: Session = Depends(get_db),
):
    if user.role == Role.family:
        from app.models import FamilyProfile

        family = db.scalar(select(FamilyProfile).where(FamilyProfile.user_id == user.id))
        q = (
            select(MatchResult)
            .join(MissingPerson, MatchResult.missing_person_id == MissingPerson.id)
            .where(MissingPerson.family_id == family.id)
        )
    elif user.role == Role.volunteer:
        from app.models import VolunteerProfile

        vol = db.scalar(select(VolunteerProfile).where(VolunteerProfile.user_id == user.id))
        q = (
            select(MatchResult)
            .join(FoundPersonReport, MatchResult.found_report_id == FoundPersonReport.id)
            .where(FoundPersonReport.volunteer_id == vol.id)
        )
    else:
        q = select(MatchResult)
    results = db.scalars(q.order_by(MatchResult.created_at.desc())).all()
    out = []
    for r in results:
        item = MatchResultOut.model_validate(r)
        item.missing_person_name = (
            "Restricted" if user.role == Role.volunteer else r.missing_person.full_name
        )
        item.found_location = r.found_report.found_location
        item.found_date = r.found_report.found_date
        item.report_ref = r.found_report.report_id
        item.quality_warnings = json.loads(r.quality_warnings) if r.quality_warnings else []
        out.append(item)
    return out
