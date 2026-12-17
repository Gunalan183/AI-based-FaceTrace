"""FaceNet facial embedding extraction via facenet-pytorch InceptionResnetV1.

Model & weights provenance
--------------------------
- Architecture: InceptionResnetV1 (FaceNet), 512-dimensional embedding.
- Weights: 'vggface2' pretrained checkpoint distributed by facenet-pytorch,
  downloaded on first use from the project's official release URLs
  (github.com/timesler/facenet-pytorch). Licence: MIT (code); weights are the
  VGGFace2-trained FaceNet release accompanying that project.
- Inference only — no training is performed.

Preprocessing follows the model card: 160x160 RGB input, pixel values scaled
to [-1, 1] via fixed_image_standardization, embeddings L2-normalised.
"""
import functools
from dataclasses import dataclass

import cv2
import numpy as np
import torch
from PIL import Image

# Same legacy-checkpoint workaround as face_detection.py — trusted weights only.
_orig_load = torch.load
torch.load = functools.partial(_orig_load, weights_only=False)

from facenet_pytorch import InceptionResnetV1  # noqa: E402


@dataclass
class EmbeddingResult:
    embedding: np.ndarray | None
    dim: int = 0
    error: str | None = None


_model: InceptionResnetV1 | None = None
MODEL_VERSION = "facenet-vggface2-512d"
EMBEDDING_DIM = 512


def get_model() -> InceptionResnetV1:
    global _model
    if _model is None:
        _model = InceptionResnetV1(pretrained="vggface2").eval()
    return _model


def _preprocess(crop_bgr: np.ndarray) -> torch.Tensor:
    """BGR crop -> model-ready tensor (1, 3, 160, 160) in [-1, 1]."""
    rgb = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2RGB)
    pil = Image.fromarray(rgb).resize((160, 160), Image.BILINEAR)
    arr = np.asarray(pil, dtype=np.float32)
    arr = (arr - 127.5) / 128.0  # fixed_image_standardization -> [-1, 1]
    return torch.tensor(arr.transpose(2, 0, 1)).unsqueeze(0)


def extract_embedding(crop_bgr: np.ndarray) -> EmbeddingResult:
    """Extract a single L2-normalised 512-d embedding from a face crop."""
    try:
        model = get_model()
    except Exception as exc:
        return EmbeddingResult(None, error=f"model_load_failed: {exc}")

    if crop_bgr is None or crop_bgr.size == 0:
        return EmbeddingResult(None, error="invalid_crop")

    try:
        with torch.no_grad():
            tensor = _preprocess(crop_bgr)
            emb = model(tensor)
        vec = emb.squeeze().cpu().numpy().astype(np.float32)
    except Exception as exc:
        return EmbeddingResult(None, error=f"inference_failed: {exc}")

    norm = np.linalg.norm(vec)
    if norm == 0 or not np.isfinite(norm):
        return EmbeddingResult(None, error="degenerate_embedding")
    vec = vec / norm  # L2 normalise — cosine similarity then equals dot product
    return EmbeddingResult(vec, dim=vec.shape[0])


def embedding_to_json(vec: np.ndarray) -> str:
    import json

    return json.dumps([round(float(x), 6) for x in vec])
