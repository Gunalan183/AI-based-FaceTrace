"""Face detection endpoint — runs MTCNN on an uploaded photo."""
import cv2
import numpy as np
from fastapi import APIRouter, Depends, HTTPException, UploadFile, status

from app.core.deps import get_current_user
from app.models import User
from app.ml.face_detection import detect_faces
from app.ml.face_embedding import EMBEDDING_DIM, MODEL_VERSION, extract_embedding
from app.services.image_service import validate_image

router = APIRouter()


@router.post("/detect")
def detect(image: UploadFile, user: User = Depends(get_current_user)):
    content = image.file.read()
    validate_image(content, image.content_type)

    arr = np.frombuffer(content, dtype=np.uint8)
    bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if bgr is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Could not decode image")

    det = detect_faces(bgr)

    quality = det.quality
    return {
        "status": "ok" if det.error is None else "failed",
        "error": det.error,
        "faces_detected": len(det.boxes),
        "boxes": det.boxes,
        "probs": [round(p, 4) for p in det.probs],
        "quality": {
            "blur_score": quality.blur_score if quality else None,
            "brightness": quality.brightness if quality else None,
            "width": quality.width if quality else None,
            "height": quality.height if quality else None,
            "warnings": quality.warnings if quality else [],
        },
    }


@router.post("/extract-embedding")
def extract(image: UploadFile, user: User = Depends(get_current_user)):
    """Detect a face and extract its FaceNet embedding.

    Returns status/dimension/quality — the raw vector is never exposed.
    """
    content = image.file.read()
    validate_image(content, image.content_type)

    arr = np.frombuffer(content, dtype=np.uint8)
    bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if bgr is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Could not decode image")

    det = detect_faces(bgr)
    base = {
        "model_version": MODEL_VERSION,
        "embedding_dim": EMBEDDING_DIM,
        "faces_detected": len(det.boxes),
        "quality_warnings": det.quality.warnings if det.quality else [],
    }
    if det.error:
        return {**base, "status": "failed", "error": det.error}
    if len(det.boxes) > 1:
        return {**base, "status": "failed", "error": "multiple_faces_detected"}

    result = extract_embedding(det.crops[0])
    if result.error:
        return {**base, "status": "failed", "error": result.error}
    return {**base, "status": "ok", "embedding_dim": result.dim}
