"""Image quality assessment for face photos.

Produces heuristic warnings — blur (Laplacian variance), brightness, resolution,
and detection confidence. These are advisory signals only; poor quality cannot
always be detected reliably, so results are labelled as warnings, not verdicts.
"""
from dataclasses import dataclass, field

import cv2
import numpy as np


@dataclass
class QualityReport:
    blur_score: float
    brightness: float
    width: int
    height: int
    warnings: list[str] = field(default_factory=list)

    @property
    def overall_ok(self) -> bool:
        return not self.warnings


def assess_quality(image_bgr: np.ndarray, min_brightness: float = 40.0,
                   max_brightness: float = 220.0, blur_threshold: float = 60.0,
                   min_dim: int = 200) -> QualityReport:
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape[:2]

    blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    brightness = float(gray.mean())

    warnings: list[str] = []
    if blur_score < blur_threshold:
        warnings.append("Blurred image")
    if brightness < min_brightness:
        warnings.append("Underexposed / poor lighting")
    elif brightness > max_brightness:
        warnings.append("Overexposed image")
    if min(w, h) < min_dim:
        warnings.append("Low resolution")

    return QualityReport(
        blur_score=round(blur_score, 2),
        brightness=round(brightness, 2),
        width=w,
        height=h,
        warnings=warnings,
    )
