from __future__ import annotations

from datetime import datetime, timedelta, timezone

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import auth_rate_limiter, get_current_user
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_secure_code,
    hash_password,
    hash_token,
    verify_password,
)
from app.database.session import get_db
from app.models.entities import CandidateProfile, RefreshToken, User, UserPreferences
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserPreferencesUpdate,
    UserProfileUpdate,
    UserResponse,
    VerifyEmailRequest,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _serialize_user(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        subscription_tier=user.subscription_tier,
        is_verified=user.is_verified,
        created_at=user.created_at,
        profile=(
            {
                "headline": user.profile.headline,
                "target_role": user.profile.target_role,
                "target_company": user.profile.target_company,
                "experience_years": user.profile.experience_years,
                "preferred_language": user.profile.preferred_language,
                "bio": user.profile.bio,
                "weak_skills": user.profile.weak_skills,
                "recommended_prep": user.profile.recommended_prep,
            }
            if user.profile
            else None
        ),
        preferences=(
            {
                "preferred_interviewer_slug": user.preferences.preferred_interviewer_slug,
                "default_difficulty": user.preferences.default_difficulty,
                "default_duration_minutes": user.preferences.default_duration_minutes,
                "default_language": user.preferences.default_language,
                "recording_consent_default": user.preferences.recording_consent_default,
                "captions_enabled": user.preferences.captions_enabled,
            }
            if user.preferences
            else None
        ),
    )


def _issue_tokens(user: User, db: Session, verification_preview: str | None = None) -> TokenResponse:
    settings = get_settings()
    access = create_access_token(user.id, user.role)
    refresh = create_refresh_token(user.id, user.role)

    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(refresh),
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        )
    )
    db.commit()

    return TokenResponse(
        access_token=access,
        refresh_token=refresh,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        verification_token_preview=verification_preview,
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    auth_rate_limiter.check(request)
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered.")

    verification_code = generate_secure_code(24)
    user = User(
        email=payload.email.lower(),
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role="candidate",
        subscription_tier="free",
        is_verified=False,
        verification_token_hash=hash_token(verification_code),
    )
    db.add(user)
    db.flush()

    db.add(CandidateProfile(user_id=user.id, target_role=payload.target_role))
    db.add(UserPreferences(user_id=user.id))
    db.commit()
    db.refresh(user)

    settings = get_settings()
    preview = verification_code if settings.ENVIRONMENT == "development" else None
    return _issue_tokens(user, db, verification_preview=preview)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    auth_rate_limiter.check(request)
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is disabled.",
        )
    return _issue_tokens(user, db)


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(payload: RefreshRequest, db: Session = Depends(get_db)):
    try:
        claims = decode_token(payload.refresh_token)
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid refresh token.") from exc

    if claims.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type.")

    token_record = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == hash_token(payload.refresh_token), RefreshToken.revoked.is_(False))
        .first()
    )
    if not token_record:
        raise HTTPException(status_code=401, detail="Refresh token has been revoked or not found.")

    user = db.get(User, claims.get("sub"))
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found.")

    token_record.revoked = True
    db.commit()
    return _issue_tokens(user, db)


@router.post("/logout")
def logout(payload: RefreshRequest, db: Session = Depends(get_db)):
    token_record = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == hash_token(payload.refresh_token))
        .first()
    )
    if token_record:
        token_record.revoked = True
        db.commit()
    return {"message": "Logged out successfully."}


@router.post("/verify-email")
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)):
    digest = hash_token(payload.token)
    user = db.query(User).filter(User.verification_token_hash == digest).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token.")
    user.is_verified = True
    user.verification_token_hash = None
    db.commit()
    return {"message": "Email verified successfully."}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    auth_rate_limiter.check(request)
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    reset_preview = None
    if user:
        raw_reset = generate_secure_code(24)
        user.reset_token_hash = hash_token(raw_reset)
        user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
        db.commit()
        if get_settings().ENVIRONMENT == "development":
            reset_preview = raw_reset
    return {
        "message": "If an account with that email exists, password reset instructions have been generated.",
        "reset_token_preview": reset_preview,
    }


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    digest = hash_token(payload.token)
    user = db.query(User).filter(User.reset_token_hash == digest).first()
    if not user or not user.reset_token_expires_at:
        raise HTTPException(status_code=400, detail="Invalid or expired password reset token.")
    expires_at = user.reset_token_expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Password reset token has expired.")

    user.hashed_password = hash_password(payload.new_password)
    user.reset_token_hash = None
    user.reset_token_expires_at = None
    db.commit()
    return {"message": "Password reset successfully."}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.patch("/profile", response_model=UserResponse)
def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    profile = current_user.profile
    if not profile:
        profile = CandidateProfile(user_id=current_user.id)
        db.add(profile)
    for field in ("headline", "target_role", "target_company", "experience_years", "preferred_language", "bio"):
        val = getattr(payload, field)
        if val is not None:
            setattr(profile, field, val)
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


@router.patch("/preferences", response_model=UserResponse)
def update_preferences(
    payload: UserPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prefs = current_user.preferences
    if not prefs:
        prefs = UserPreferences(user_id=current_user.id)
        db.add(prefs)
    for field in (
        "preferred_interviewer_slug",
        "default_difficulty",
        "default_duration_minutes",
        "default_language",
        "recording_consent_default",
        "captions_enabled",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(prefs, field, val)
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)
