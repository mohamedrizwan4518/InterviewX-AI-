from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.deps import require_admin
from app.database.session import get_db
from app.models.entities import Company, InterviewSession, User
from app.services.provider_status import get_system_providers_status
from app.services.redis_cache import cache_service
from app.services.retention import purge_expired_recordings

router = APIRouter(prefix="/admin", tags=["Admin Console"])


class UserAdminPatch(BaseModel):
    role: str | None = None
    subscription_tier: str | None = None
    is_active: bool | None = None


class CompanyCreateRequest(BaseModel):
    name: str
    industry: str
    interview_style: str
    focus_areas: list[str]
    description: str


@router.get("/users")
def list_users_admin(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Return user metadata only—never exposes private resumes or recordings."""
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "subscription_tier": u.subscription_tier,
            "is_active": u.is_active,
            "is_verified": u.is_verified,
            "created_at": u.created_at.isoformat(),
        }
        for u in users
    ]


@router.patch("/users/{user_id}")
def update_user_admin(
    user_id: str,
    payload: UserAdminPatch,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if payload.role in ("candidate", "admin"):
        user.role = payload.role
    if payload.subscription_tier in ("free", "pro", "premium"):
        user.subscription_tier = payload.subscription_tier
    if payload.is_active is not None:
        user.is_active = payload.is_active
    db.commit()
    return {"message": "User updated.", "id": user.id}


@router.get("/metrics")
def system_metrics_admin(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return {
        "users_count": db.query(User).count(),
        "sessions_count": db.query(InterviewSession).count(),
        "active_sessions": db.query(InterviewSession).filter(InterviewSession.status == "active").count(),
        "completed_sessions": db.query(InterviewSession).filter(InterviewSession.status == "completed").count(),
        "cache_backend": cache_service.backend_name(),
        "providers": get_system_providers_status().model_dump(),
    }


@router.post("/purge-expired-recordings")
def admin_purge_expired_recordings(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    purged = purge_expired_recordings(db)
    return {"purged_count": purged}


@router.post("/companies")
def create_company_template(
    payload: CompanyCreateRequest,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    exists = db.query(Company).filter(Company.name.ilike(payload.name.strip())).first()
    if exists:
        raise HTTPException(status_code=409, detail="Company template already exists.")
    company = Company(**payload.model_dump())
    db.add(company)
    db.commit()
    db.refresh(company)
    return company


@router.delete("/companies/{company_id}")
def delete_company_template(
    company_id: str,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    company = db.get(Company, company_id)
    if not company:
        raise HTTPException(status_code=404, detail="Company template not found.")
    db.delete(company)
    db.commit()
    return {"message": "Company template deleted.", "id": company_id}
