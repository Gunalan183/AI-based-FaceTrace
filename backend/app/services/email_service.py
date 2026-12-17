"""SMTP email delivery with retry handling.

Config (env): SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM,
SMTP_USE_TLS, APP_BASE_URL. When SMTP_HOST is empty, sending is skipped and
the caller falls back to console output (development mode).
"""
import logging
import smtplib
import socket
import ssl
import time
from email.message import EmailMessage

from app.core.config import settings

logger = logging.getLogger("facetrace.email")

MAX_ATTEMPTS = 2
RETRY_DELAY_SECONDS = 2


def smtp_configured() -> bool:
    return bool(settings.smtp_host)


def _send_once(to: str, subject: str, text: str, html: str | None) -> None:
    msg = EmailMessage()
    msg["From"] = settings.smtp_from or settings.smtp_user or "facetrace@localhost"
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(text)
    if html:
        msg.add_alternative(html, subtype="html")

    if settings.smtp_ssl:
        context = ssl.create_default_context()
        with smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, timeout=15, context=context) as server:
            if settings.smtp_user:
                server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)
    elif settings.smtp_use_tls:
        context = ssl.create_default_context()
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            server.starttls(context=context)
            if settings.smtp_user:
                server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)
    else:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            if settings.smtp_user:
                server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)


def send_email(to: str, subject: str, text: str, html: str | None = None) -> str:
    """Send an email. Returns 'sent' | 'failed' | 'skipped'.

    Temporary failures (connection, timeout, server disconnect) are retried
    once; permanent failures (auth, recipient) fail immediately.
    """
    if not smtp_configured():
        logger.info("SMTP not configured — skipping email to %s (%s)", to, subject)
        return "skipped"

    last_exc: Exception | None = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            _send_once(to, subject, text, html)
            return "sent"
        except (smtplib.SMTPConnectError, smtplib.SMTPServerDisconnected,
                smtplib.SMTPResponseException, socket.timeout, ConnectionError,
                ssl.SSLError, OSError) as exc:
            last_exc = exc
            logger.warning("SMTP attempt %d/%d failed for %s: %s", attempt, MAX_ATTEMPTS, to, exc)
            if attempt < MAX_ATTEMPTS:
                time.sleep(RETRY_DELAY_SECONDS)
    logger.error("Email to %s permanently failed: %s", to, last_exc)
    return "failed"
