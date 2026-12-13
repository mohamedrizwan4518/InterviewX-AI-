from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


class EducationItem(BaseModel):
    degree: str = Field(default="", max_length=120)
    institution: str = Field(default="", max_length=160)
    field_of_study: str = Field(default="", max_length=120)
    year: str = Field(default="", max_length=32)
    grade: str = Field(default="", max_length=32)


class ExperienceItem(BaseModel):
    role: str = Field(default="", max_length=120)
    company: str = Field(default="", max_length=140)
    kind: str = Field(default="Full-Time", max_length=40)
    duration: str = Field(default="", max_length=64)
    highlights: str = Field(default="", max_length=1200)


class ProjectItem(BaseModel):
    name: str = Field(default="", max_length=140)
    tech_stack: str = Field(default="", max_length=240)
    description: str = Field(default="", max_length=1200)
    link: str = Field(default="", max_length=300)


class CertificationItem(BaseModel):
    name: str = Field(default="", max_length=160)
    issuer: str = Field(default="", max_length=120)
    year: str = Field(default="", max_length=32)
    credential_id: str = Field(default="", max_length=120)


class CandidateDossierInput(BaseModel):
    phone: str | None = Field(default=None, max_length=40)
    location: str | None = Field(default=None, max_length=120)
    linkedin_url: str | None = Field(default=None, max_length=300)
    github_url: str | None = Field(default=None, max_length=300)
    portfolio_url: str | None = Field(default=None, max_length=300)
    career_goal: str | None = Field(default=None, max_length=1200)
    skills: list[str] = Field(default_factory=list)
    education: list[EducationItem] = Field(default_factory=list)
    experience: list[ExperienceItem] = Field(default_factory=list)
    projects: list[ProjectItem] = Field(default_factory=list)
    certifications: list[CertificationItem] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)
    languages_spoken: list[str] = Field(default_factory=list)
    extras: dict[str, Any] = Field(default_factory=dict)


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    target_role: str | None = Field(default=None, max_length=120)
    target_company: str | None = Field(default=None, max_length=120)
    headline: str | None = Field(default=None, max_length=200)
    experience_years: float = Field(default=0.0, ge=0, le=60)
    preferred_language: str = Field(default="English", max_length=32)
    bio: str | None = Field(default=None, max_length=2000)
    dossier: CandidateDossierInput | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RefreshRequest(BaseModel):
    refresh_token: str


class VerifyEmailRequest(BaseModel):
    token: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    verification_token_preview: str | None = None


class UserProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    headline: str | None = Field(default=None, max_length=200)
    target_role: str | None = Field(default=None, max_length=120)
    target_company: str | None = Field(default=None, max_length=120)
    experience_years: float | None = Field(default=None, ge=0, le=60)
    preferred_language: str | None = Field(default=None, max_length=32)
    bio: str | None = None
    dossier: CandidateDossierInput | None = None


class UserPreferencesUpdate(BaseModel):
    preferred_interviewer_slug: str | None = None
    default_difficulty: str | None = None
    default_duration_minutes: int | None = Field(default=None, ge=10, le=120)
    default_language: str | None = None
    recording_consent_default: bool | None = None
    captions_enabled: bool | None = None


class UserResponse(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    role: str
    subscription_tier: str
    is_verified: bool
    created_at: datetime
    profile: dict[str, Any] | None = None
    preferences: dict[str, Any] | None = None

    model_config = {"from_attributes": True}
