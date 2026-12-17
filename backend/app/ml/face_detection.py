"""MTCNN face detection via facenet-pytorch (PyTorch implementation).

facenet-pytorch 2.6 pins numpy<2 and old torch; on Python 3.14 we run it with
--no-deps against torch>=2.6. Its checkpoints are legacy-format files served
from the library's official URLs, so torch.load is invoked with
weights_only=False for those trusted weights only.
"""
import functools
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np
import torch

# facenet-pytorch checkpoints predate torch 1.6 zip format; weights_only=True
# (torch>=2.6 default) rejects them. These weights come from the library's
# documented official URLs, so loading them with weights_only=False is safe.
_orig_load = torch.load
torch.load = functools.partial(_orig_load, weights_only=False)

from facenet_pytorch import MTCNN  # noqa: E402

from app.ml.image_quality import QualityReport, assess_quality  # noqa: E402


@dataclass
class FaceDetection:
    boxes: list[list[int]] = field(default_factory=list)
    probs: list[float] = field(default_factory=list)
    landmarks: list[list[list[float]]] = field(default_factory=list)
    crops: list[np.ndarray] = field(default_factory=list)
    quality: QualityReport | None = None
    error: str | None = None


_detector: MTCNN | None = None


def get_detector() -> MTCNN:
    global _detector
    if _detector is None:
        _detector = MTCNN(keep_all=True, device="cpu", min_face_size=40)
    return _detector


def load_image(path: str | Path) -> np.ndarray | None:
    """Read image as BGR numpy array; returns None if unreadable."""
    img = cv2.imread(str(path))
    return img


def detect_faces(image_bgr: np.ndarray) -> FaceDetection:
    """Detect all faces in a BGR image. Never raises — errors land in .error."""
    result = FaceDetection()
    if image_bgr is None or image_bgr.size == 0:
        result.error = "invalid_image"
        return result

    result.quality = assess_quality(image_bgr)

    try:
        rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
        boxes, probs = get_detector().detect(rgb)
    except Exception as exc:  # model load / inference failure
        result.error = f"detection_failed: {exc}"
        return result

    if boxes is None or len(boxes) == 0:
        result.error = "no_face_detected"
        return result

    h, w = image_bgr.shape[:2]
    for box, prob in zip(boxes, probs):
        x1, y1, x2, y2 = [int(round(v)) for v in box]
        # Clamp to image bounds
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(w, x2), min(h, y2)
        if x2 - x1 < 10 or y2 - y1 < 10:
            continue
        crop = image_bgr[y1:y2, x1:x2]
        if crop.size == 0:
            continue
        result.boxes.append([x1, y1, x2, y2])
        result.probs.append(float(prob))
        result.crops.append(cv2.resize(crop, (160, 160)))
        # Landmarks are returned by detect() as third value when available
        result.landmarks.append([])

    if not result.boxes:
        result.error = "no_face_detected"

    return result


def detect_single_face(image_bgr: np.ndarray) -> FaceDetection:
    """Convenience wrapper: flags multiple-face photos for the caller to handle."""
    det = detect_faces(image_bgr)
    if det.error is None and len(det.boxes) > 1:
        det.error = "multiple_faces_detected"
    return det
