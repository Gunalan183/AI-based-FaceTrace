"""SQLAlchemy models for FaceTrace."""
import enum
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean, DateTime, Enum, Float, ForeignKey, Integer, String, Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.db import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Role(str, enum.Enum):
    family = "family"
    volunteer = "volunteer"
    admin = "admin"


class UserStatus(str, enum.Enum):
    active = "Active"
    pending = "Pending"
    suspended = "Suspended"


class MatchStatus(str, enum.Enum):
    processing = "Processing"
    potential_match = "Potential Match"
    pending_verification = "Pending Verification"
    approved = "Approved"
    rejected = "Rejected"
    no_match = "No Match"
    under_review = "Under Review"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    phone: Mapped[str | None] = mapped_column(String(40))
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[Role] = mapped_column(Enum(Role), default=Role.family)
    status: Mapped[UserStatus] = mapped_column(Enum(UserStatus), default=UserStatus.active)
    otp_hash: Mapped[str | None] = mapped_column(String(255))
    otp_expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    consent_version: Mapped[str | None] = mapped_column(String(20))
    deletion_requested: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    family_profile: Mapped["FamilyProfile | None"] = relationship(back_populates="user", uselist=False)
    volunteer_profile: Mapped["VolunteerProfile | None"] = relationship(back_populates="user", uselist=False)


class FamilyProfile(Base):
    __tablename__ = "family_profiles"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    address: Mapped[str | None] = mapped_column(String(255))

    user: Mapped[User] = relationship(back_populates="family_profile")
    missing_persons: Mapped[list["MissingPerson"]] = relationship(back_populates="family")


class VolunteerProfile(Base):
    __tablename__ = "volunteer_profiles"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    organisation: Mapped[str | None] = mapped_column(String(160))
    authorised: Mapped[bool] = mapped_column(Boolean, default=False)

    user: Mapped[User] = relationship(back_populates="volunteer_profile")
    found_reports: Mapped[list["FoundPersonReport"]] = relationship(back_populates="volunteer")


class MissingPerson(Base):
    __tablename__ = "missing_persons"

    id: Mapped[int] = mapped_column(primary_key=True)
    person_id: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(160))
    age: Mapped[int]
    gender: Mapped[str] = mapped_column(String(20))
    last_seen_location: Mapped[str] = mapped_column(String(255))
    missing_date: Mapped[str] = mapped_column(String(20))
    height: Mapped[str | None] = mapped_column(String(40))
    identifying_marks: Mapped[str | None] = mapped_column(Text)
    description: Mapped[str] = mapped_column(Text)
    contact_info: Mapped[str] = mapped_column(String(255))
    photo_path: Mapped[str | None] = mapped_column(String(500))
    status: Mapped[str] = mapped_column(String(20), default="Active")
    family_id: Mapped[int] = mapped_column(ForeignKey("family_profiles.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    family: Mapped[FamilyProfile] = relationship(back_populates="missing_persons")
    embeddings: Mapped[list["FaceEmbedding"]] = relationship(back_populates="missing_person")
    match_results: Mapped[list["MatchResult"]] = relationship(back_populates="missing_person")

    @property
    def has_photo(self) -> bool:
        return bool(self.photo_path)


class FoundPersonReport(Base):
    __tablename__ = "found_person_reports"

    id: Mapped[int] = mapped_column(primary_key=True)
    report_id: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    found_location: Mapped[str] = mapped_column(String(255))
    found_date: Mapped[str] = mapped_column(String(20))
    description: Mapped[str] = mapped_column(Text)
    photo_path: Mapped[str | None] = mapped_column(String(500))
    status: Mapped[MatchStatus] = mapped_column(Enum(MatchStatus), default=MatchStatus.processing)
    volunteer_id: Mapped[int] = mapped_column(ForeignKey("volunteer_profiles.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    volunteer: Mapped[VolunteerProfile] = relationship(back_populates="found_reports")
    embeddings: Mapped[list["FaceEmbedding"]] = relationship(back_populates="found_report")
    match_results: Mapped[list["MatchResult"]] = relationship(back_populates="found_report")

    @property
    def has_photo(self) -> bool:
        return bool(self.photo_path)


class FaceEmbedding(Base):
    """Stores facial embedding vectors as JSON. Sensitive biometric data — access restricted."""

    __tablename__ = "face_embeddings"

    id: Mapped[int] = mapped_column(primary_key=True)
    embedding: Mapped[str] = mapped_column(Text)  # JSON array of floats
    model_version: Mapped[str] = mapped_column(String(60), default="facenet-v1")
    quality_score: Mapped[float | None] = mapped_column(Float)
    quality_warnings: Mapped[str | None] = mapped_column(Text)  # JSON array
    missing_person_id: Mapped[int | None] = mapped_column(ForeignKey("missing_persons.id"))
    found_report_id: Mapped[int | None] = mapped_column(ForeignKey("found_person_reports.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    missing_person: Mapped[MissingPerson | None] = relationship(back_populates="embeddings")
    found_report: Mapped[FoundPersonReport | None] = relationship(back_populates="embeddings")


class MatchResult(Base):
    __tablename__ = "match_results"

    id: Mapped[int] = mapped_column(primary_key=True)
    match_id: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    missing_person_id: Mapped[int] = mapped_column(ForeignKey("missing_persons.id"))
    found_report_id: Mapped[int] = mapped_column(ForeignKey("found_person_reports.id"))
    similarity: Mapped[float] = mapped_column(Float)
    euclidean_distance: Mapped[float | None] = mapped_column(Float)
    status: Mapped[MatchStatus] = mapped_column(Enum(MatchStatus), default=MatchStatus.potential_match)
    quality_warnings: Mapped[str | None] = mapped_column(Text)  # JSON array
    model_version: Mapped[str] = mapped_column(String(60))
    threshold: Mapped[float] = mapped_column(Float)
    ground_truth: Mapped[str | None] = mapped_column(String(20))  # genuine | impostor (admin-labelled)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    missing_person: Mapped[MissingPerson] = relationship(back_populates="match_results")
    found_report: Mapped[FoundPersonReport] = relationship(back_populates="match_results")
    verification: Mapped["FamilyVerification | None"] = relationship(back_populates="match", uselist=False)


class FamilyVerification(Base):
    __tablename__ = "family_verifications"

    id: Mapped[int] = mapped_column(primary_key=True)
    match_id: Mapped[int] = mapped_column(ForeignKey("match_results.id"), unique=True)
    decision: Mapped[str | None] = mapped_column(String(20))  # approved | rejected
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    info_released_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    match: Mapped[MatchResult] = relationship(back_populates="verification")


class FalseMatchHistory(Base):
    __tablename__ = "false_match_history"

    id: Mapped[int] = mapped_column(primary_key=True)
    match_id: Mapped[int] = mapped_column(ForeignKey("match_results.id"), index=True)
    found_report_id: Mapped[int] = mapped_column(ForeignKey("found_person_reports.id"))
    candidate_id: Mapped[int] = mapped_column(ForeignKey("missing_persons.id"))
    similarity_score: Mapped[float]
    verification_status: Mapped[str]
    rejection_reason: Mapped[str | None] = mapped_column(String(120))
    image_quality: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Feedback(Base):
    __tablename__ = "feedback"

    id: Mapped[int] = mapped_column(primary_key=True)
    match_id: Mapped[int] = mapped_column(ForeignKey("match_results.id"))
    reason: Mapped[str] = mapped_column(String(120))
    comments: Mapped[str | None] = mapped_column(Text)
    submitted_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class RefreshToken(Base):
    """Server-side refresh token tracking for rotation + revocation."""

    __tablename__ = "refresh_tokens"

    id: Mapped[int] = mapped_column(primary_key=True)
    jti: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    message: Mapped[str] = mapped_column(Text)
    type: Mapped[str] = mapped_column(String(40), default="system")
    read: Mapped[bool] = mapped_column(Boolean, default=False)
    email_status: Mapped[str] = mapped_column(String(20), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(120))
    entity: Mapped[str] = mapped_column(String(60))
    entity_id: Mapped[str | None] = mapped_column(String(60))
    ip_address: Mapped[str | None] = mapped_column(String(60))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
