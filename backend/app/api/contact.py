"""Public contact form — delivers the message to all admin users."""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import log_activity
from app.database.db import get_db
from app.models import Role, User
from app.schemas import ContactRequest
from app.services.notification_service import notify

router = APIRouter()


@router.post("", status_code=201)
def submit_contact(body: ContactRequest, db: Session = Depends(get_db)):
    admins = db.scalars(select(User).where(User.role == Role.admin)).all()
    for admin in admins:
        notify(
            db, admin.id,
            f"Contact form: {body.subject}",
            f"From {body.name} <{body.email}>:\n\n{body.message}",
            "system",
        )
    log_activity(db, None, "Contact form submitted", "Contact", body.email)
    db.commit()
    return {"status": "sent"}
