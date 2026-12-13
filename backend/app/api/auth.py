from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path
import uuid

import jwt
from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Request, UploadFile, status
from fastapi.responses import FileResponse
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
from app.models.entities import CandidateDossier, CandidateProfile, RefreshToken, User, UserPreferences
from app.resume.extractor import analyze_resume_text, extract_text_from_file
from app.services.email_service import (
    send_password_reset_email,
    send_verification_email,
    smtp_is_configured,
)
from app.schemas.auth import (
    CandidateDossierInput,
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

ALLOWED_PHOTO_EXT = {"jpg", "jpeg", "png", "webp"}


def _dossier_completeness(user: User) -> int:
    score = 15 if user.full_name else 0
    if user.profile:
        if user.profile.target_role:
            score += 10
        if user.profile.headline or user.profile.bio:
            score += 10
    d = user.dossier
    if d:
        if d.photo_filename:
            score += 10
        if d.skills:
            score += 15
        if d.education:
            score += 10
        if d.experience:
            score += 10
        if d.projects:
            score += 10
        if d.certifications or d.achievements:
            score += 10
    return min(score, 100)


def _upsert_dossier(db: Session, user_id: str, d_in: CandidateDossierInput | None) -> CandidateDossier:
    dossier = db.query(CandidateDossier).filter(CandidateDossier.user_id == user_id).first()
    if not dossier:
        dossier = CandidateDossier(user_id=user_id)
        db.add(dossier)
        db.flush()
    if not d_in:
        return dossier

    for field in ("phone", "location", "linkedin_url", "github_url", "portfolio_url", "career_goal"):
        val = getattr(d_in, field)
        if val is not None:
            setattr(dossier, field, val.strip() or None)
    dossier.skills = [s.strip() for s in d_in.skills if s.strip()][:50]
    dossier.education = [e.model_dump() for e in d_in.education if e.degree.strip() or e.institution.strip()]
    dossier.experience = [e.model_dump() for e in d_in.experience if e.role.strip() or e.company.strip()]
    dossier.projects = [p.model_dump() for p in d_in.projects if p.name.strip() or p.description.strip()]
    dossier.certifications = [c.model_dump() for c in d_in.certifications if c.name.strip()]
    dossier.achievements = [a.strip() for a in d_in.achievements if a.strip()][:20]
    dossier.languages_spoken = [lang.strip() for lang in d_in.languages_spoken if lang.strip()][:12]
    if d_in.extras:
        dossier.extras = dict(d_in.extras)
    return dossier


def _serialize_user(user: User) -> UserResponse:
    d = user.dossier
    settings = get_settings()
    photo_url = (
        f"{settings.API_V1_PREFIX}/auth/photos/{user.id}/{d.photo_filename}"
        if d and d.photo_filename
        else None
    )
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
                "photo_url": photo_url,
                "completeness_score": _dossier_completeness(user),
                "dossier": (
                    {
                        "phone": d.phone,
                        "location": d.location,
                        "linkedin_url": d.linkedin_url,
                        "github_url": d.github_url,
                        "portfolio_url": d.portfolio_url,
                        "career_goal": d.career_goal,
                        "skills": d.skills,
                        "education": d.education,
                        "experience": d.experience,
                        "projects": d.projects,
                        "certifications": d.certifications,
                        "achievements": d.achievements,
                        "languages_spoken": d.languages_spoken,
                        "extras": d.extras,
                    }
                    if d
                    else None
                ),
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
def register(
    payload: RegisterRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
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

    db.add(
        CandidateProfile(
            user_id=user.id,
            headline=payload.headline,
            target_role=payload.target_role,
            target_company=payload.target_company,
            experience_years=payload.experience_years,
            preferred_language=payload.preferred_language,
            bio=payload.bio,
        )
    )
    _upsert_dossier(db, user.id, payload.dossier)
    db.add(UserPreferences(user_id=user.id, default_language=payload.preferred_language))
    db.commit()
    db.refresh(user)

    settings = get_settings()
    if smtp_is_configured():
        background_tasks.add_task(send_verification_email, user.email, user.full_name, verification_code)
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
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    auth_rate_limiter.check(request)
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    reset_preview = None
    if user:
        raw_reset = generate_secure_code(24)
        user.reset_token_hash = hash_token(raw_reset)
        user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
        db.commit()
        if smtp_is_configured():
            background_tasks.add_task(send_password_reset_email, user.email, raw_reset)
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
    if payload.dossier is not None:
        _upsert_dossier(db, current_user.id, payload.dossier)
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


@router.post("/preview-resume")
async def preview_resume_for_signup(
    request: Request,
    file: UploadFile = File(...),
):
    """Parse a PDF/DOCX resume before or during signup to auto-populate structured profile fields."""
    auth_rate_limiter.check(request)
    if not file.filename or "." not in file.filename:
        raise HTTPException(status_code=400, detail="Valid PDF or DOCX file required.")
    ext = file.filename.rsplit(".", 1)[-1].lower()
    if ext not in {"pdf", "docx"}:
        raise HTTPException(status_code=400, detail="Only PDF and DOCX resumes are supported.")

    settings = get_settings()
    content = await file.read()
    if len(content) > settings.MAX_RESUME_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Resume exceeds maximum allowed size.")

    tmp_dir = Path(settings.UPLOAD_DIR) / "_preview"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    tmp_file = tmp_dir / f"{uuid.uuid4()}.{ext}"
    tmp_file.write_bytes(content)
    try:
        raw_text = extract_text_from_file(tmp_file, ext)
        parsed_data, completeness = analyze_resume_text(raw_text)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse resume: {exc}") from exc
    finally:
        tmp_file.unlink(missing_ok=True)

    return {"parsed_data": parsed_data, "completeness_score": completeness}


@router.post("/me/photo", response_model=UserResponse)
async def upload_profile_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename or "." not in file.filename:
        raise HTTPException(status_code=400, detail="Valid JPG, PNG, or WebP photo required.")
    ext = file.filename.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_PHOTO_EXT:
        raise HTTPException(status_code=400, detail="Only JPG, PNG, and WebP photos are supported.")

    content = await file.read()
    if len(content) > 3 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Profile photo must be under 3 MB.")

    settings = get_settings()
    photo_dir = Path(settings.UPLOAD_DIR) / "photos" / current_user.id
    photo_dir.mkdir(parents=True, exist_ok=True)
    for old in photo_dir.glob("*"):
        old.unlink(missing_ok=True)

    filename = f"{uuid.uuid4()}.{ext}"
    (photo_dir / filename).write_bytes(content)

    dossier = _upsert_dossier(db, current_user.id, None)
    dossier.photo_filename = filename
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


@router.get("/photos/{user_id}/{filename}")
def get_profile_photo(user_id: str, filename: str):
    if ".." in user_id or "/" in user_id or ".." in filename or "/" in filename:
        raise HTTPException(status_code=400, detail="Invalid photo path.")
    settings = get_settings()
    path = Path(settings.UPLOAD_DIR) / "photos" / user_id / filename
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Photo not found.")
    return FileResponse(path)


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
