from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException
from google import genai
from google.genai import types
from openai import AsyncOpenAI
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.entities import CareerLearningPlan, InterviewSession, Resume, User

router = APIRouter(prefix="/coach", tags=["AI Career Coach"])


@router.get("/roadmap")
def get_latest_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(CareerLearningPlan)
        .filter(CareerLearningPlan.user_id == current_user.id)
        .order_by(CareerLearningPlan.created_at.desc())
        .first()
    )
    if not plan:
        return {"has_plan": False, "plan": None}
    return {
        "has_plan": True,
        "plan": {
            "id": plan.id,
            "target_role": plan.target_role,
            "weak_topics": plan.weak_topics,
            "daily_tasks": plan.daily_tasks,
            "weekly_roadmap": plan.weekly_roadmap,
            "recommended_roles": plan.recommended_roles,
            "resume_tips": plan.resume_tips,
            "created_at": plan.created_at.isoformat(),
        },
    }


@router.post("/generate")
async def generate_career_roadmap(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if not settings.OPENAI_API_KEY.strip() and not settings.GEMINI_API_KEY.strip():
        raise HTTPException(
            status_code=503,
            detail="Configure OPENAI_API_KEY or GEMINI_API_KEY in .env to generate a personalized AI Career Coach roadmap.",
        )

    target_role = (
        current_user.profile.target_role
        if current_user.profile and current_user.profile.target_role
        else "Software Engineer"
    )
    resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id, Resume.is_active.is_(True))
        .first()
    )
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id, InterviewSession.status == "completed")
        .order_by(InterviewSession.created_at.desc())
        .limit(5)
        .all()
    )

    weak_notes: list[str] = []
    for s in sessions:
        if s.evaluation:
            weak_notes.extend(s.evaluation.missing_concepts[:3])
            weak_notes.extend(s.evaluation.weaknesses[:2])

    skills = resume.parsed_data.get("skills", []) if resume else []
    prompt = (
        "Create a personalized corporate interview preparation plan and return ONLY valid JSON with keys:\n"
        "weak_topics (array of strings), "
        "daily_tasks (array of objects {day: string, task: string, focus: string}), "
        "weekly_roadmap (array of objects {week: string, milestone: string, practice_goal: string}), "
        "recommended_roles (array of strings), "
        "resume_tips (array of strings).\n"
        f"Candidate Name: {current_user.full_name}\n"
        f"Target Role: {target_role}\n"
        f"Current Resume Skills: {', '.join(skills) or 'None uploaded yet'}\n"
        f"Observed Weak Areas: {', '.join(weak_notes) or 'Baseline assessment needed'}\n"
    )

    raw_json = ""
    if settings.OPENAI_API_KEY.strip():
        try:
            client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            resp = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
                temperature=0.4,
            )
            raw_json = resp.choices[0].message.content or ""
        except Exception:
            if not settings.GEMINI_API_KEY.strip():
                raise

    if not raw_json:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        resp = await client.aio.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.4,
            ),
        )
        raw_json = resp.text or "{}"

    data = json.loads(raw_json)
    plan = CareerLearningPlan(
        user_id=current_user.id,
        target_role=target_role,
        weak_topics=data.get("weak_topics", []),
        daily_tasks=data.get("daily_tasks", []),
        weekly_roadmap=data.get("weekly_roadmap", []),
        recommended_roles=data.get("recommended_roles", []),
        resume_tips=data.get("resume_tips", []),
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return {
        "has_plan": True,
        "plan": {
            "id": plan.id,
            "target_role": plan.target_role,
            "weak_topics": plan.weak_topics,
            "daily_tasks": plan.daily_tasks,
            "weekly_roadmap": plan.weekly_roadmap,
            "recommended_roles": plan.recommended_roles,
            "resume_tips": plan.resume_tips,
            "created_at": plan.created_at.isoformat(),
        },
    }
