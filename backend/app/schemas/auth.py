from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    target_role: str | None = Field(default=None, max_length=120)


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
