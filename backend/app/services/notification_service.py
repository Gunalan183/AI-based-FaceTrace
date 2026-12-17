"""Reusable notification service — in-app record + optional email delivery.

Every notification is stored in the `notifications` table (history) with an
`email_status` of pending/sent/failed/skipped. When SMTP is not configured,
email_status='skipped' and callers may fall back to console output (dev).
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Notification, User
from app.services.email_service import send_email, smtp_configured
from app.services.email_templates import render_email, render_otp_email


def notify(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    type: str = "system",
    send_email_flag: bool = True,
) -> Notification:
    user = db.get(User, user_id)
    n = Notification(user_id=user_id, title=title, message=message, type=type, email_status="pending")
    db.add(n)
    db.flush()  # ensure row exists for status tracking

    if send_email_flag and user is not None and user.email:
        subject, text, html = render_email(title, message, type, settings.app_base_url)
        status = send_email(user.email, subject, text, html)
        n.email_status = status
    else:
        n.email_status = "skipped"
    return n


def send_otp_email(email: str, otp: str, purpose: str = "verify") -> str:
    """Deliver an OTP by email. Returns 'sent' | 'failed' | 'skipped'."""
    subject, text, html = render_otp_email(otp, purpose, settings.app_base_url)
    return send_email(email, subject, text, html)


def email_enabled() -> bool:
    return smtp_configured()
