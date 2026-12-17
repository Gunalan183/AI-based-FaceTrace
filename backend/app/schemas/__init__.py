"""Pydantic schemas for FaceTrace API."""
import json
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


# ---------- Auth ----------

class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = None
    password: str = Field(min_length=8, max_length=128)
    role: Literal["family", "volunteer"] = "family"
    consent: bool = Field(default=False, description="Must be true — lawful processing consent")


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    role: str


class RefreshRequest(BaseModel):
    refresh_token: str


class OTPRequest(BaseModel):
    email: EmailStr


class OTPVerifyRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6)


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp: str = Field(min_length=6, max_length=6)
    new_password: str = Field(min_length=8, max_length=128)


# ---------- Users / profiles ----------

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    phone: str | None
    role: str
    status: str
    deletion_requested: bool = False
    created_at: datetime


class FamilyProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    address: str | None
    user: UserOut | None = None


class VolunteerProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    organisation: str | None
    authorised: bool
    user: UserOut | None = None


class ProfileUpdate(BaseModel):
    name: str | None = None
    phone: str | None = None
    address: str | None = None
    organisation: str | None = None


# ---------- Missing persons ----------

class MissingPersonCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    age: int = Field(ge=1, le=120)
    gender: Literal["Male", "Female", "Other"]
    last_seen_location: str = Field(min_length=2, max_length=255)
    missing_date: str
    height: str | None = None
    identifying_marks: str | None = None
    description: str = Field(min_length=5)
    contact_info: str = Field(min_length=3, max_length=255)


class MissingPersonUpdate(BaseModel):
    full_name: str | None = None
    age: int | None = Field(default=None, ge=1, le=120)
    gender: Literal["Male", "Female", "Other"] | None = None
    last_seen_location: str | None = None
    missing_date: str | None = None
    height: str | None = None
    identifying_marks: str | None = None
    description: str | None = None
    contact_info: str | None = None
    status: str | None = None


class MissingPersonOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    person_id: str
    full_name: str
    age: int
    gender: str
    last_seen_location: str
    missing_date: str
    height: str | None
    identifying_marks: str | None
    description: str
    contact_info: str
    status: str
    has_photo: bool = False
    created_at: datetime


# ---------- Found person reports ----------

class FoundReportCreate(BaseModel):
    found_location: str = Field(min_length=2, max_length=255)
    found_date: str
    description: str = Field(min_length=5)


class FoundReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    report_id: str
    found_location: str
    found_date: str
    description: str
    status: str
    has_photo: bool = False
    created_at: datetime


# ---------- Matching ----------

class MatchResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    match_id: str
    missing_person_id: int
    missing_person_name: str | None = None
    found_report_id: int
    found_location: str | None = None
    found_date: str | None = None
    report_ref: str | None = None
    similarity: float
    euclidean_distance: float | None
    status: str
    quality_warnings: list[str] = []
    model_version: str
    threshold: float
    ground_truth: str | None = None
    created_at: datetime

    @field_validator("quality_warnings", mode="before")
    @classmethod
    def _parse_warnings(cls, v):
        if isinstance(v, str):
            try:
                return json.loads(v)
            except (ValueError, TypeError):
                return []
        return v


class ProcessMatchResponse(BaseModel):
    report_id: int
    status: str
    candidates_found: int
    message: str


# ---------- Verification / feedback ----------

class RejectRequest(BaseModel):
    reason: str = Field(min_length=2, max_length=120)
    comments: str | None = None


class VerificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    match_id: int
    decision: str | None
    decided_at: datetime | None


class FeedbackCreate(BaseModel):
    match_id: int
    reason: str = Field(min_length=2, max_length=120)
    comments: str | None = None


class FalseMatchOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    match_id: int
    match_ref: str | None = None
    found_report_id: int
    candidate_id: int
    similarity_score: float
    verification_status: str
    rejection_reason: str | None
    image_quality: str | None
    created_at: datetime


class ContactRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    subject: str = Field(min_length=2, max_length=200)
    message: str = Field(min_length=10, max_length=5000)


class GroundTruthRequest(BaseModel):
    label: Literal["genuine", "impostor"] | None = None


# ---------- Notifications / logs ----------

class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    message: str
    type: str
    read: bool
    created_at: datetime


class ActivityLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int | None
    action: str
    entity: str
    entity_id: str | None
    created_at: datetime


# ---------- Admin ----------

class AdminDashboardOut(BaseModel):
    total_families: int
    total_volunteers: int
    total_missing_persons: int
    total_found_reports: int
    potential_matches: int
    approved_matches: int
    rejected_matches: int
    pending_verification: int


class AdminUserOut(UserOut):
    pass
