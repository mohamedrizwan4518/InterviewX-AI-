from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_admin
from app.database.session import get_db
from app.models.entities import InterviewSession, JobDescription, Resume, User
from app.schemas.dashboard import DashboardSummary, SystemProvidersStatus
from app.services.provider_status import get_system_providers_status

router = APIRouter(tags=["Dashboard & System"])


@router.get("/system/providers", response_model=SystemProvidersStatus)
def read_providers_status():
    return get_system_providers_status()


@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.desc())
        .all()
    )
    completed = [s for s in sessions if s.status == "completed"]
    upcoming = [s for s in sessions if s.status in ("scheduled", "active")]

    scored = [s for s in completed if s.evaluation is not None]
    avg_score = round(sum(s.evaluation.overall_score for s in scored) / len(scored), 1) if scored else 0.0
    tech_score = round(sum(s.evaluation.technical_score for s in scored) / len(scored), 1) if scored else 0.0
    comm_score = round(sum(s.evaluation.communication_score for s in scored) / len(scored), 1) if scored else 0.0

    active_resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id, Resume.is_active.is_(True))
        .order_by(Resume.created_at.desc())
        .first()
    )
    latest_jd = (
        db.query(JobDescription)
        .filter(JobDescription.user_id == current_user.id)
        .order_by(JobDescription.created_at.desc())
        .first()
    )

    weak_skills: list[str] = []
    rec_prep: list[str] = []
    for s in scored[:5]:
        if s.evaluation:
            weak_skills.extend(s.evaluation.missing_concepts[:2])
            rec_prep.extend(s.evaluation.recommended_topics[:2])
    if latest_jd and latest_jd.missing_skills:
        weak_skills.extend(latest_jd.missing_skills[:3])

    dedup_weak = list(dict.fromkeys(weak_skills))[:6]
    dedup_prep = list(dict.fromkeys(rec_prep))[:6]
    if not dedup_prep:
        dedup_prep = [
            "Upload your latest PDF/DOCX resume for tailored cross-questioning",
            "Complete a 20-minute Technical + Behavioral calibration round",
        ]

    progress_series = [
        {
            "label": s.created_at.strftime("%b %d"),
            "overall": s.evaluation.overall_score if s.evaluation else (s.overall_score or 0),
            "technical": s.evaluation.technical_score if s.evaluation else 0,
            "communication": s.evaluation.communication_score if s.evaluation else 0,
        }
        for s in reversed(scored[:10])
    ]

    dossier = current_user.dossier
    dossier_skills = list(dossier.skills) if dossier and dossier.skills else []
    resume_skills = list(active_resume.parsed_data.get("skills", [])) if active_resume else []
    combined_skills = list(dict.fromkeys(resume_skills + dossier_skills))

    return DashboardSummary(
        welcome_name=current_user.full_name,
        target_role=current_user.profile.target_role if current_user.profile else None,
        target_company=current_user.profile.target_company if current_user.profile else None,
        total_interviews=len(sessions),
        completed_interviews=len(completed),
        average_score=avg_score,
        technical_performance=tech_score,
        communication_performance=comm_score,
        weak_skill_areas=dedup_weak,
        recommended_preparation=dedup_prep,
        resume_status={
            "uploaded": active_resume is not None or bool(combined_skills),
            "filename": (
                active_resume.filename
                if active_resume
                else ("Sign-Up Candidate Profile" if combined_skills else None)
            ),
            "completeness_score": active_resume.completeness_score if active_resume else (75 if combined_skills else 0),
            "skills_count": len(combined_skills),
            "skills": combined_skills[:14],
        },
        job_match_overview=(
            {
                "title": latest_jd.title,
                "company_name": latest_jd.company_name,
                "match_score": latest_jd.match_score,
                "missing_skills": latest_jd.missing_skills,
            }
            if latest_jd
            else None
        ),
        progress_series=progress_series,
        recent_interviews=[
            {
                "id": s.id,
                "title": s.title,
                "interview_mode": s.interview_mode,
                "company_name": s.company_name,
                "status": s.status,
                "overall_score": s.evaluation.overall_score if s.evaluation else s.overall_score,
                "created_at": s.created_at.isoformat(),
            }
            for s in sessions[:6]
        ],
        upcoming_sessions=[
            {
                "id": s.id,
                "title": s.title,
                "interview_mode": s.interview_mode,
                "difficulty": s.difficulty,
                "status": s.status,
                "created_at": s.created_at.isoformat(),
            }
            for s in upcoming[:4]
        ],
    )


@router.get("/admin/overview")
def admin_overview(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Privacy-preserving admin metrics (no private resumes or recordings exposed)."""
    total_users = db.query(User).count()
    total_sessions = db.query(InterviewSession).count()
    active_sessions = db.query(InterviewSession).filter(InterviewSession.status == "active").count()
    return {
        "total_users": total_users,
        "total_sessions": total_sessions,
        "active_sessions": active_sessions,
        "providers": get_system_providers_status().model_dump(),
    }
