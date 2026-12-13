from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.interviewer_engine import generate_structured_json
from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.entities import (
    CareerLearningPlan,
    InterviewSession,
    Resume,
    StarStory,
    User,
)

router = APIRouter(prefix="/coach", tags=["AI Career Coach"])


class DrillQuestionRequest(BaseModel):
    topic: str = Field(default="System Design", max_length=80)
    difficulty: str = Field(default="intermediate", max_length=32)
    company: str | None = Field(default=None, max_length=80)


class DrillEvaluateRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=80)
    question: str = Field(min_length=5, max_length=2000)
    answer: str = Field(min_length=5, max_length=6000)
    elapsed_seconds: int = Field(default=45, ge=1, le=600)


class StarStoryCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=120)
    competency: str = Field(default="Ownership & Impact", max_length=64)
    situation: str = Field(min_length=5, max_length=1200)
    task: str = Field(min_length=5, max_length=1200)
    action: str = Field(min_length=5, max_length=2000)
    result: str = Field(min_length=5, max_length=1200)
    polish_with_ai: bool = True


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

    resume_skills = resume.parsed_data.get("skills", []) if resume else []
    dossier_skills = current_user.dossier.skills if current_user.dossier and current_user.dossier.skills else []
    skills = list(dict.fromkeys(list(resume_skills) + list(dossier_skills)))
    projects_note = (
        "; ".join(p.get("name", "") for p in (current_user.dossier.projects or [])[:4])
        if current_user.dossier
        else ""
    )
    prompt = (
        "Create a personalized corporate interview preparation plan and return ONLY valid JSON with keys:\n"
        "weak_topics (array of strings), "
        "daily_tasks (array of objects {day: string, task: string, focus: string}), "
        "weekly_roadmap (array of objects {week: string, milestone: string, practice_goal: string}), "
        "recommended_roles (array of strings), "
        "resume_tips (array of strings).\n"
        f"Candidate Name: {current_user.full_name}\n"
        f"Target Role: {target_role}\n"
        f"Current Skills: {', '.join(skills) or 'None listed yet'}\n"
        f"Saved Projects: {projects_note or 'None listed yet'}\n"
        f"Observed Weak Areas: {', '.join(weak_notes) or 'Baseline assessment needed'}\n"
    )

    data, err = await generate_structured_json(prompt, temperature=0.4, max_tokens=1100)
    if err or not data:
        raise HTTPException(status_code=503, detail=err or "Could not generate roadmap.")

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


@router.post("/drill/question")
async def generate_rapid_drill_question(
    payload: DrillQuestionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id, Resume.is_active.is_(True))
        .first()
    )
    resume_skills = resume.parsed_data.get("skills", [])[:8] if resume else []
    dossier_skills = current_user.dossier.skills[:8] if current_user.dossier and current_user.dossier.skills else []
    skills = list(dict.fromkeys(list(resume_skills) + list(dossier_skills)))[:10]
    prompt = (
        "Generate one sharp, realistic 60-second corporate rapid-fire interview prompt. "
        "Return ONLY valid JSON with keys: "
        "question (string), target_signals (array of 3 concise concepts expected in a strong answer), "
        "time_limit_seconds (integer 60).\n"
        f"Topic: {payload.topic} | Difficulty: {payload.difficulty} | "
        f"Company Style: {payload.company or 'Top Tech Corporate'} | "
        f"Candidate Skills: {', '.join(skills) or 'General Engineering'}"
    )
    data, err = await generate_structured_json(prompt, temperature=0.6, max_tokens=360)
    if err or not data:
        raise HTTPException(status_code=503, detail=err or "Could not generate drill prompt.")
    return {
        "topic": payload.topic,
        "difficulty": payload.difficulty,
        "question": data.get("question", ""),
        "target_signals": data.get("target_signals", []),
        "time_limit_seconds": int(data.get("time_limit_seconds", 60)),
    }


@router.post("/drill/evaluate")
async def evaluate_rapid_drill(
    payload: DrillEvaluateRequest,
    current_user: User = Depends(get_current_user),
):
    prompt = (
        "Evaluate this rapid-fire corporate interview answer and craft an Executive Rewrite showing how a top-1% candidate would deliver the same points crisply in 45 seconds. "
        "Return ONLY valid JSON with keys: "
        "score (integer 0-100), strengths (array of 2-3 short strings), "
        "missing_signals (array of 2-3 short strings), "
        "executive_rewrite (string: 3-4 crisp, natural spoken sentences), "
        "delivery_tip (string: 1 actionable phrasing or pacing tip).\n"
        f"Topic: {payload.topic} | Time Spent: {payload.elapsed_seconds}s\n"
        f"Question: {payload.question}\n"
        f"Candidate Answer: {payload.answer}"
    )
    data, err = await generate_structured_json(prompt, temperature=0.35, max_tokens=600)
    if err or not data:
        raise HTTPException(status_code=503, detail=err or "Could not evaluate drill answer.")
    return data


def _serialize_story(row: StarStory) -> dict:
    return {
        "id": row.id,
        "title": row.title,
        "competency": row.competency,
        "situation": row.situation,
        "task": row.task,
        "action": row.action,
        "result": row.result,
        "hook_line": row.hook_line,
        "polished_pitch": row.polished_pitch,
        "created_at": row.created_at.isoformat(),
    }


def _user_stories(db: Session, user_id: str) -> list[dict]:
    rows = (
        db.query(StarStory)
        .filter(StarStory.user_id == user_id)
        .order_by(StarStory.created_at.desc())
        .limit(25)
        .all()
    )
    return [_serialize_story(r) for r in rows]


@router.get("/star-stories")
def list_star_stories(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return {"stories": _user_stories(db, current_user.id)}


@router.post("/star-stories")
async def create_star_story(
    payload: StarStoryCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    polished_pitch = ""
    hook_line = ""
    if payload.polish_with_ai:
        prompt = (
            "Rewrite the following candidate STAR behavioral draft into a natural, high-impact 45-second spoken corporate pitch. "
            "Return ONLY valid JSON with keys: hook_line (1 memorable summary sentence), "
            "polished_pitch (3-5 concise spoken sentences emphasizing quantified action and result).\n"
            f"Competency: {payload.competency} | Title: {payload.title}\n"
            f"Situation: {payload.situation}\nTask: {payload.task}\n"
            f"Action: {payload.action}\nResult: {payload.result}"
        )
        data, _ = await generate_structured_json(prompt, temperature=0.45, max_tokens=450)
        if data:
            hook_line = str(data.get("hook_line", ""))[:290]
            polished_pitch = str(data.get("polished_pitch", ""))

    story = StarStory(
        user_id=current_user.id,
        title=payload.title.strip(),
        competency=payload.competency,
        situation=payload.situation.strip(),
        task=payload.task.strip(),
        action=payload.action.strip(),
        result=payload.result.strip(),
        hook_line=hook_line,
        polished_pitch=polished_pitch,
    )
    db.add(story)
    db.commit()
    db.refresh(story)
    return {"story": _serialize_story(story), "stories": _user_stories(db, current_user.id)}


@router.delete("/star-stories/{story_id}")
def delete_star_story(
    story_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(StarStory)
        .filter(StarStory.id == story_id, StarStory.user_id == current_user.id)
        .first()
    )
    if row:
        db.delete(row)
        db.commit()
    return {"stories": _user_stories(db, current_user.id)}
