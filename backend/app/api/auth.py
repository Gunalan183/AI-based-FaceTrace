"""Authentication endpoints: register, login, OTP, refresh, logout."""
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.deps import get_current_user, log_activity
from app.core.security import (
    create_access_token, create_refresh_token, decode_token,
    generate_otp, hash_otp, hash_password, verify_otp, verify_password,
)
from app.database.db import get_db
from app.models import (
    FamilyProfile, RefreshToken, Role, User, UserStatus, VolunteerProfile,
)
from app.schemas import (
    LoginRequest, OTPRequest, OTPVerifyRequest, RefreshRequest,
    RegisterRequest, ResetPasswordRequest, TokenResponse, UserOut,
)
from app.services.notification_service import email_enabled, notify, send_otp_email

router = APIRouter()

OTP_TTL_MINUTES = 10
OTP_MAX_ATTEMPTS_WINDOW = 60  # resend allowed once per minute


def _deliver_otp(email: str, otp: str, purpose: str) -> None:
    """Send OTP via SMTP when configured; otherwise print for dev only."""
    if email_enabled():
        result = send_otp_email(email, otp, purpose)
        if result == "failed":
            print(f"[WARN] OTP email to {email} failed — code not delivered")
    else:
        print(f"[DEV] OTP for {email}: {otp}")


def _aware(dt: datetime) -> datetime:
    """SQLite returns naive datetimes; treat them as UTC."""
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _token_response(user: User, db: Session) -> TokenResponse:
    refresh = create_refresh_token(user.id)
    jti = decode_token(refresh)["jti"]
    exp = decode_token(refresh)["exp"]
    db.add(RefreshToken(
        jti=jti, user_id=user.id,
        expires_at=datetime.fromtimestamp(exp, tz=timezone.utc),
    ))
    db.commit()
    return TokenResponse(
        access_token=create_access_token(user.id, user.role.value),
        refresh_token=refresh,
        role=user.role.value,
    )


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.scalar(select(User).where(User.email == body.email))
    if existing:
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    if not body.consent:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Consent to data processing is required")

    role = Role(body.role)
    status_ = UserStatus.pending if role == Role.volunteer else UserStatus.active
    user = User(
        name=body.name, email=body.email, phone=body.phone,
        password_hash=hash_password(body.password), role=role, status=status_,
        consent_at=datetime.now(timezone.utc), consent_version="1.0",
    )
    db.add(user)
    db.flush()
    if role == Role.family:
        db.add(FamilyProfile(user_id=user.id))
    else:
        db.add(VolunteerProfile(user_id=user.id, authorised=False))
        # Volunteer must verify email via OTP before activation
        otp, otp_hash = generate_otp()
        user.otp_hash = otp_hash
        user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=OTP_TTL_MINUTES)
        _deliver_otp(user.email, otp, "verify")
        notify(db, user.id, "Verify your email", "Your FaceTrace verification code has been emailed to you.", "account")
    log_activity(db, user.id, "Registered account", "User", str(user.id))
    db.commit()
    return _token_response(user, db)


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    if user is None or not verify_password(body.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    if user.status == UserStatus.suspended:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Account suspended")
    if user.role == Role.volunteer and not user.volunteer_profile.authorised:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Volunteer account pending authorisation")
    log_activity(db, user.id, "Logged in", "User", str(user.id))
    db.commit()
    return _token_response(user, db)


@router.post("/verify-otp")
def verify(body: OTPVerifyRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Account not found")
    if user.otp_expires_at is None or _aware(user.otp_expires_at) < datetime.now(timezone.utc):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "OTP expired — request a new one")
    if not verify_otp(body.otp, user.otp_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid OTP")
    user.otp_hash = None
    user.otp_expires_at = None
    log_activity(db, user.id, "OTP verified", "User", str(user.id))
    db.commit()

    # Volunteers: OTP verification activates the account — no admin approval needed.
    if user.role == Role.volunteer:
        profile = user.volunteer_profile
        if profile and not profile.authorised:
            profile.authorised = True
        if user.status == UserStatus.pending:
            user.status = UserStatus.active
        db.commit()
        tokens = _token_response(user, db)
        return {"status": "verified", "tokens": tokens.model_dump()}
    return {"status": "verified"}


@router.post("/request-otp")
def request_otp(body: OTPRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    if user is None or user.role != Role.volunteer:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Volunteer account not found")
    now = datetime.now(timezone.utc)
    if user.otp_expires_at and _aware(user.otp_expires_at) > now - timedelta(minutes=OTP_TTL_MINUTES - OTP_MAX_ATTEMPTS_WINDOW):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Please wait before requesting a new OTP")
    otp, otp_hash = generate_otp()
    user.otp_hash = otp_hash
    user.otp_expires_at = now + timedelta(minutes=OTP_TTL_MINUTES)
    _deliver_otp(user.email, otp, "verify")
    log_activity(db, user.id, "OTP requested", "User", str(user.id))
    db.commit()
    return {"status": "otp_sent"}


@router.post("/refresh", response_model=TokenResponse)
def refresh(body: RefreshRequest, db: Session = Depends(get_db)):
    try:
        payload = decode_token(body.refresh_token)
        if payload.get("type") != "refresh":
            raise ValueError("wrong token type")
        user = db.get(User, int(payload["sub"]))
    except Exception:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid refresh token")
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not found")

    # Server-side validation + rotation: the presented token must exist,
    # be unrevoked and unexpired; it is revoked before issuing a new pair.
    record = db.scalar(select(RefreshToken).where(RefreshToken.jti == payload["jti"]))
    now = datetime.now(timezone.utc)
    if record is None or record.revoked or _aware(record.expires_at) < now:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Refresh token revoked or expired")
    record.revoked = True
    db.commit()
    return _token_response(user, db)


@router.post("/logout")
def logout(body: RefreshRequest | None = None, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if body is not None:
        try:
            payload = decode_token(body.refresh_token)
            record = db.scalar(select(RefreshToken).where(RefreshToken.jti == payload.get("jti")))
            if record and record.user_id == user.id:
                record.revoked = True
        except Exception:
            pass
    log_activity(db, user.id, "Logged out", "User", str(user.id))
    db.commit()
    return {"status": "logged_out"}


@router.post("/forgot-password")
def forgot_password(body: OTPRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    if user is not None:
        otp, otp_hash = generate_otp()
        user.otp_hash = otp_hash
        user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=OTP_TTL_MINUTES)
        _deliver_otp(user.email, otp, "password_reset")
        log_activity(db, user.id, "Password reset requested", "User", str(user.id))
        db.commit()
    # Always return success to avoid account enumeration
    return {"status": "reset_initiated"}


@router.post("/reset-password")
def reset_password(body: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Account not found")
    if user.otp_expires_at is None or _aware(user.otp_expires_at) < datetime.now(timezone.utc):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "OTP expired — request a new one")
    if not verify_otp(body.otp, user.otp_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid OTP")
    user.password_hash = hash_password(body.new_password)
    user.otp_hash = None
    user.otp_expires_at = None
    log_activity(db, user.id, "Password reset completed", "User", str(user.id))
    notify(db, user.id, "Password updated",
           "Your FaceTrace password was reset successfully. If this was not you, contact support immediately.",
           "account")
    db.commit()
    return {"status": "password_updated"}


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/request-deletion")
def request_deletion(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Account deletion workflow: flags the account and alerts admins.
    Actual removal is performed by an admin (DELETE /admin/users/{id})."""
    if user.deletion_requested:
        return {"status": "already_requested"}
    user.deletion_requested = True
    log_activity(db, user.id, "Account deletion requested", "User", str(user.id))
    from app.models import Role as _Role

    for admin_user in db.scalars(select(User).where(User.role == _Role.admin)).all():
        notify(db, admin_user.id, "Account deletion requested",
               f"{user.name} ({user.email}) requested account deletion.", "account")
    db.commit()
    return {"status": "deletion_requested"}
