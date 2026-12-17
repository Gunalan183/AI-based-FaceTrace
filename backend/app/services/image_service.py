"""Image upload validation and secure storage.

Validates actual file *contents* (not just the declared MIME type) using Pillow,
enforces size limits, stores files under backend/uploads with unguessable names,
and never exposes them via public URLs — photos are served through
authenticated endpoints only.
"""
import io
import os
import uuid

from fastapi import HTTPException, UploadFile, status
from PIL import Image, UnidentifiedImageError

from app.core.config import settings

ALLOWED_FORMATS = {"JPEG": "jpg", "PNG": "png"}
MIN_DIMENSION = 64  # px — smaller images can't yield reliable face crops


def validate_image(content: bytes, declared_type: str | None) -> str:
    """Return canonical extension. Raises HTTPException on invalid input."""
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(content) == 0:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Empty file")
    if len(content) > max_bytes:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                            f"File exceeds {settings.max_upload_size_mb} MB limit")
    try:
        img = Image.open(io.BytesIO(content))
        img.verify()
        img = Image.open(io.BytesIO(content))  # re-open after verify
        fmt = img.format
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "File is not a valid image")

    if fmt not in ALLOWED_FORMATS:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Only JPEG and PNG images are allowed")
    if img.width < MIN_DIMENSION or img.height < MIN_DIMENSION:
        raise HTTPException(status.HTTP_400_BAD_REQUEST,
                            f"Image too small — minimum {MIN_DIMENSION}x{MIN_DIMENSION}px required")
    if declared_type and not declared_type.startswith("image/"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid content type")
    return ALLOWED_FORMATS[fmt]


def save_upload(content: bytes, ext: str, kind: str) -> str:
    """Persist image under uploads/<kind>/ with a random name. Returns relative path."""
    upload_root = os.path.abspath(settings.upload_dir)
    dest_dir = os.path.join(upload_root, kind)
    os.makedirs(dest_dir, exist_ok=True)
    filename = f"{uuid.uuid4().hex}.{ext}"
    dest = os.path.join(dest_dir, filename)
    # Guard against path traversal: dest must stay inside upload root
    if not os.path.abspath(dest).startswith(upload_root + os.sep):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid upload path")
    with open(dest, "wb") as f:
        f.write(content)
    return os.path.join(kind, filename)


async def save_upload_file(file: UploadFile, kind: str) -> str:
    content = await file.read()
    ext = validate_image(content, file.content_type)
    return save_upload(content, ext, kind)


def resolve_upload_path(relative: str) -> str:
    """Resolve a stored relative path inside the upload root (traversal-safe)."""
    root = os.path.abspath(settings.upload_dir)
    path = os.path.abspath(os.path.join(root, relative))
    if not path.startswith(root + os.sep):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid file path")
    if not os.path.isfile(path):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
    return path


def media_type_for(path: str) -> str:
    return "image/png" if path.lower().endswith(".png") else "image/jpeg"
