from fastapi import APIRouter

from app.api import admin, auth, contact, face, family, false_matches, matching, notifications, volunteer, verification

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(face.router, prefix="/face", tags=["face"])
api_router.include_router(family.router, prefix="/family", tags=["family"])
api_router.include_router(volunteer.router, prefix="/volunteer", tags=["volunteer"])
api_router.include_router(matching.router, prefix="/matching", tags=["matching"])
api_router.include_router(verification.router, prefix="/verification", tags=["verification"])
api_router.include_router(false_matches.router, prefix="/false-matches", tags=["false-matches"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["notifications"])
api_router.include_router(contact.router, prefix="/contact", tags=["contact"])
api_router.include_router(admin.router, prefix="/admin", tags=["admin"])
