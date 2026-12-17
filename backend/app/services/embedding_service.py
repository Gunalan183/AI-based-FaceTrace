"""Pipeline glue: image -> MTCNN detection -> FaceNet embedding -> DB row.

Used by photo-upload endpoints. Failures are reported, never faked:
if the model can't load or no usable face is found, no embedding is created.
"""
import json

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.ml.face_detection import detect_faces, load_image
from app.ml.face_embedding import MODEL_VERSION, extract_embedding, embedding_to_json
from app.models import FaceEmbedding
from app.services.image_service import resolve_upload_path


def generate_embedding_for_photo(
    db: Session,
    photo_path: str,
    missing_person_id: int | None = None,
    found_report_id: int | None = None,
) -> dict:
    """Run detection + embedding on a stored photo. Returns a status dict."""
    # A re-uploaded photo replaces the previous one — drop stale embeddings
    # so matching never compares against an outdated image.
    conds = []
    if missing_person_id:
        conds.append(FaceEmbedding.missing_person_id == missing_person_id)
    if found_report_id:
        conds.append(FaceEmbedding.found_report_id == found_report_id)
    stale = db.scalars(select(FaceEmbedding).where(or_(*conds))).all() if conds else []
    for old in stale:
        db.delete(old)
    if stale:
        db.flush()

    img = load_image(resolve_upload_path(photo_path))
    if img is None:
        return {"status": "failed", "error": "image_unreadable"}

    det = detect_faces(img)
    if det.error:
        return {"status": "failed", "error": det.error,
                "faces_detected": len(det.boxes),
                "quality_warnings": det.quality.warnings if det.quality else []}

    if len(det.boxes) > 1:
        # Do not silently pick a face from a group photo
        return {"status": "failed", "error": "multiple_faces_detected",
                "faces_detected": len(det.boxes)}

    result = extract_embedding(det.crops[0])
    if result.error:
        return {"status": "failed", "error": result.error}

    emb = FaceEmbedding(
        embedding=embedding_to_json(result.embedding),
        model_version=MODEL_VERSION,
        quality_score=round(sum(det.probs) / len(det.probs), 4),
        quality_warnings=json.dumps(det.quality.warnings if det.quality else []),
        missing_person_id=missing_person_id,
        found_report_id=found_report_id,
    )
    db.add(emb)
    db.commit()
    return {
        "status": "ok",
        "embedding_id": emb.id,
        "dim": result.dim,
        "faces_detected": 1,
        "quality_warnings": det.quality.warnings if det.quality else [],
    }
