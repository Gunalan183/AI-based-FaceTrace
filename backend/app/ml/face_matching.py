"""Facial similarity engine: cosine similarity + Euclidean distance.

Embeddings are L2-normalised 512-d FaceNet vectors, so cosine similarity
equals the dot product. Scores are *similarity measures only* — they are
never treated as identity probabilities; every result stays a
"potential match" pending family verification.
"""
import math

import numpy as np

from app.ml.face_embedding import EMBEDDING_DIM


def to_vector(raw) -> np.ndarray | None:
    """Parse a stored embedding (JSON string or list) into a float32 vector.

    Returns None if the value is not a valid EMBEDDING_DIM vector.
    """
    import json

    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except (ValueError, TypeError):
            return None
    if isinstance(raw, np.ndarray):
        if raw.ndim == 1 and raw.shape[0] == EMBEDDING_DIM:
            vec = raw.astype(np.float32)
            return vec if np.isfinite(vec).all() else None
        return None
    if not isinstance(raw, (list, tuple)) or len(raw) != EMBEDDING_DIM:
        return None
    try:
        vec = np.asarray(raw, dtype=np.float32)
    except (ValueError, TypeError):
        return None
    if vec.shape != (EMBEDDING_DIM,) or not np.isfinite(vec).all():
        return None
    return vec


def is_valid_embedding(raw) -> bool:
    return to_vector(raw) is not None


def cosine_similarity(a, b) -> float:
    """Cosine similarity in [-1, 1]. Zero-norm or mismatched input -> 0.0."""
    va, vb = to_vector(a), to_vector(b)
    if va is None or vb is None:
        return 0.0
    na, nb = float(np.linalg.norm(va)), float(np.linalg.norm(vb))
    if na == 0.0 or nb == 0.0:
        return 0.0
    return float(np.dot(va, vb) / (na * nb))


def euclidean_distance(a, b) -> float | None:
    """L2 distance between two valid embeddings, else None."""
    va, vb = to_vector(a), to_vector(b)
    if va is None or vb is None:
        return None
    return float(np.linalg.norm(va - vb))


def rank_candidates(
    candidates: list[tuple[int, float]],
    threshold: float,
    top_k: int = 10,
) -> list[tuple[int, float]]:
    """Filter by threshold, sort by similarity desc, cap at top_k.

    candidates: list of (missing_person_id, similarity) — already deduplicated
    per person by the caller. Returns [] when nothing clears the threshold.
    """
    valid = [(pid, sim) for pid, sim in candidates if sim >= threshold]
    valid.sort(key=lambda x: x[1], reverse=True)
    return valid[:top_k]
