"""Email templates for FaceTrace notifications.

Privacy rule: emails contain only the notification title/message and a link
back to the app — never photos, embeddings, or unnecessary personal data.
All links require authentication in the app.
"""

_TYPE_LABELS = {
    "match": "Match Update",
    "verification": "Verification Update",
    "account": "Account",
    "system": "Notification",
}


def render_email(title: str, message: str, ntype: str, app_url: str) -> tuple[str, str, str]:
    """Return (subject, text_body, html_body)."""
    label = _TYPE_LABELS.get(ntype, "Notification")
    subject = f"FaceTrace — {label}: {title}"
    cta_url = f"{app_url}/login"

    text = (
        f"{title}\n\n{message}\n\n"
        f"Sign in to FaceTrace to view details: {cta_url}\n\n"
        "This is an automated message from FaceTrace. "
        "Please do not share sensitive personal information by email."
    )
    html = f"""<!DOCTYPE html>
<html><body style="font-family:Arial,sans-serif;color:#0F172A;max-width:560px;margin:auto">
  <div style="background:#0F172A;color:#fff;padding:16px 24px;border-radius:8px 8px 0 0">
    <strong>FaceTrace</strong> &middot; {label}
  </div>
  <div style="border:1px solid #E2E8F0;border-top:none;padding:24px;border-radius:0 0 8px 8px">
    <h2 style="font-size:18px;margin:0 0 12px">{title}</h2>
    <p style="font-size:14px;line-height:1.6;color:#334155">{message}</p>
    <p style="margin:24px 0">
      <a href="{cta_url}" style="background:#2563EB;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-size:14px">
        Sign in to FaceTrace
      </a>
    </p>
    <p style="font-size:12px;color:#94A3B8">
      This is an automated message. For your security, details are only visible after signing in.
      Never share your password or OTP.
    </p>
  </div>
</body></html>"""
    return subject, text, html


def render_otp_email(otp: str, purpose: str, app_url: str) -> tuple[str, str, str]:
    """OTP delivery email. purpose: 'verify' | 'password_reset'."""
    if purpose == "password_reset":
        title = "Password reset code"
        intro = "We received a request to reset your FaceTrace password."
    else:
        title = "Email verification code"
        intro = "Welcome to FaceTrace — please verify your email address."
    subject = f"FaceTrace — {title}"
    text = f"{intro}\n\nYour verification code is: {otp}\n\nIt expires in 10 minutes.\nIf you did not request this, ignore this email."
    html = f"""<!DOCTYPE html>
<html><body style="font-family:Arial,sans-serif;color:#0F172A;max-width:560px;margin:auto">
  <div style="background:#0F172A;color:#fff;padding:16px 24px;border-radius:8px 8px 0 0"><strong>FaceTrace</strong></div>
  <div style="border:1px solid #E2E8F0;border-top:none;padding:24px;border-radius:0 0 8px 8px">
    <h2 style="font-size:18px;margin:0 0 12px">{title}</h2>
    <p style="font-size:14px;line-height:1.6;color:#334155">{intro}</p>
    <p style="font-size:28px;font-weight:bold;letter-spacing:6px;text-align:center;margin:24px 0">{otp}</p>
    <p style="font-size:13px;color:#64748B">This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>
  </div>
</body></html>"""
    return subject, text, html
