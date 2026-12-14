from __future__ import annotations

import json
import re
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.agents.panel_orchestrator import (
    build_gd_peer_instruction,
    build_panel_agent_instruction,
    select_gd_peer,
    select_panel_agent,
)
from app.ai.interviewer_engine import (
    build_interviewer_system_prompt,
    generate_ai_turn,
    generate_coach_hint,
    generate_interview_evaluation,
)
from app.core.config import get_settings
from app.core.deps import get_current_user
from app.services.redis_cache import cache_service
from app.database.session import get_db
from app.models.entities import (
    Interviewer,
    InterviewEvaluation,
    InterviewQuestion,
    InterviewRound,
    InterviewSession,
    JobDescription,
    Resume,
    TranscriptEntry,
    User,
)
from app.schemas.interview import (
    AvatarSessionResponse,
    CoachHintRequest,
    EvaluationOut,
    InterviewCreateRequest,
    InterviewerOut,
    InterviewMessageRequest,
    InterviewSessionOut,
    QuestionOut,
    RealtimeVoiceTokenResponse,
    TranscriptEntryOut,
)
from app.services.avatar_provider import (
    create_openai_realtime_client_secret,
    create_photorealistic_avatar_session,
    end_photorealistic_avatar_session,
)

router = APIRouter(tags=["Interviews & Avatars"])


DEFAULT_REPLICA_MAP = {
    "marcus-vance-hr": "r7473bbefa5d",
    "david-chen-tech": "rbb3d627a705",
    "arjun-mehta-em": "rff4f230c435",
    "elena-rostova-hr": "rc8992fe8e8e",
    "priya-nair-tech": "ra60269d91d3",
    "claire-bennett-hm": "r042bf0ddb46",
    "ryan-park-cloud": "r8495a788aa1",
    "kenji-sato-ai": "r79996137c01",
    "nadia-kapoor-vp": "r8fbdfb197a8",
    "sophia-lin-pm": "r12de861fc9f",
    "maya-wu-campus": "r1ce7f5b22d4",
    "amara-brooks-fe": "r1be256ed5f2",
}


async def _fetch_tavus_replica_previews() -> dict[str, dict[str, str]]:
    cached = cache_service.get_json("tavus:replica_previews")
    if cached:
        return cached
    settings = get_settings()
    if not settings.TAVUS_API_KEY.strip():
        return {}
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                "https://tavusapi.com/v2/replicas?verbose=true&limit=50",
                headers={"x-api-key": settings.TAVUS_API_KEY},
            )
            if resp.status_code >= 400:
                return {}
            mapping: dict[str, dict[str, str]] = {}
            for item in resp.json().get("data", []):
                rid = item.get("replica_id")
                if rid and item.get("thumbnail_video_url"):
                    mapping[rid] = {
                        "video": item["thumbnail_video_url"],
                        "image": item.get("thumbnail_image_url") or "",
                    }
            if mapping:
                cache_service.set_json("tavus:replica_previews", mapping, ttl_seconds=1800)
            return mapping
    except httpx.HTTPError:
        return {}


@router.get("/interviewers", response_model=list[InterviewerOut])
async def list_interviewers(db: Session = Depends(get_db)):
    rows = db.query(Interviewer).order_by(Interviewer.gender_presentation.asc(), Interviewer.name.asc()).all()
    previews = await _fetch_tavus_replica_previews()
    result: list[InterviewerOut] = []
    for row in rows:
        rep_id = DEFAULT_REPLICA_MAP.get(row.slug) or row.provider_avatar_id
        media = previews.get(rep_id or "", {})
        out = InterviewerOut.model_validate(row)
        out.provider_avatar_id = rep_id
        out.preview_video_url = media.get("video")
        out.preview_image_url = media.get("image")
        result.append(out)
    return result


@router.post("/interviews", response_model=InterviewSessionOut, status_code=status.HTTP_201_CREATED)
def create_interview_session(
    payload: InterviewCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    interviewer = None
    if payload.interviewer_slug:
        interviewer = db.query(Interviewer).filter(Interviewer.slug == payload.interviewer_slug).first()
    if not interviewer:
        interviewer = db.query(Interviewer).first()

    if payload.resume_id:
        resume = db.query(Resume).filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id).first()
        if not resume:
            raise HTTPException(status_code=404, detail="Selected resume not found.")
    if payload.job_description_id:
        jd = (
            db.query(JobDescription)
            .filter(JobDescription.id == payload.job_description_id, JobDescription.user_id == current_user.id)
            .first()
        )
        if not jd:
            raise HTTPException(status_code=404, detail="Selected job description not found.")

    session = InterviewSession(
        user_id=current_user.id,
        interviewer_id=interviewer.id if interviewer else None,
        resume_id=payload.resume_id,
        job_description_id=payload.job_description_id,
        title=payload.title.strip(),
        interview_mode=payload.interview_mode,
        difficulty=payload.difficulty,
        language=payload.language,
        duration_minutes=payload.duration_minutes,
        company_name=payload.company_name,
        target_role=payload.target_role,
        personality=payload.personality,
        status="active",
        conversational_state="idle",
        recording_consent=payload.recording_consent,
        is_panel_mode=payload.is_panel_mode,
        started_at=datetime.now(timezone.utc),
    )
    db.add(session)
    db.flush()

    db.add(
        InterviewRound(
            session_id=session.id,
            round_number=1,
            round_type=payload.interview_mode,
            title=f"Round 1 — {payload.interview_mode.replace('_', ' ').title()}",
            agent_role=interviewer.role_title if interviewer else "AI Interviewer",
            status="active",
        )
    )
    db.commit()
    db.refresh(session)
    return session


@router.get("/interviews", response_model=list[InterviewSessionOut])
def list_interviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.desc())
        .all()
    )


@router.get("/interviews/{session_id}", response_model=InterviewSessionOut)
def get_interview(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user.id)
    return session


@router.post("/interviews/{session_id}/avatar-session", response_model=AvatarSessionResponse)
async def start_avatar_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user.id)
    resume = db.get(Resume, session.resume_id) if session.resume_id else None
    jd = db.get(JobDescription, session.job_description_id) if session.job_description_id else None
    context = build_interviewer_system_prompt(session, session.interviewer, resume, jd)

    avatar_resp = await create_photorealistic_avatar_session(session, session.interviewer, context)
    if avatar_resp.session_id:
        session.external_avatar_session_id = avatar_resp.session_id
    if avatar_resp.stream_url:
        session.external_avatar_url = avatar_resp.stream_url
    db.commit()
    return avatar_resp


@router.post("/interviews/{session_id}/realtime-token", response_model=RealtimeVoiceTokenResponse)
async def mint_realtime_voice_token(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user.id)
    resume = db.get(Resume, session.resume_id) if session.resume_id else None
    jd = db.get(JobDescription, session.job_description_id) if session.job_description_id else None
    instructions = build_interviewer_system_prompt(session, session.interviewer, resume, jd)
    voice = session.interviewer.voice_name if session.interviewer else "marin"
    return await create_openai_realtime_client_secret(instructions=instructions, voice=voice)


@router.post("/interviews/{session_id}/start-turn")
async def trigger_opening_turn(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user.id)
    existing = (
        db.query(TranscriptEntry)
        .filter(TranscriptEntry.session_id == session.id)
        .order_by(TranscriptEntry.created_at.asc())
        .all()
    )
    if existing:
        return {"configured": True, "reply": existing[0].text, "already_started": True}

    resume = db.get(Resume, session.resume_id) if session.resume_id else None
    jd = db.get(JobDescription, session.job_description_id) if session.job_description_id else None
    sys_prompt = build_interviewer_system_prompt(session, session.interviewer, resume, jd)
    speaker_name = session.interviewer.name if session.interviewer else "AI Interviewer"
    if session.interview_mode == "group_discussion":
        peer = select_gd_peer(0)
        sys_prompt = build_gd_peer_instruction(sys_prompt, peer, [])
        speaker_name = f"{peer.display_name} ({peer.role_title})"
    elif session.is_panel_mode:
        agent = select_panel_agent(0)
        sys_prompt = build_panel_agent_instruction(sys_prompt, agent, [])
        speaker_name = f"{agent.display_name} ({agent.role_title})"

    result = await generate_ai_turn(sys_prompt, [], user_message=None)

    if result["reply"]:
        db.add(
            TranscriptEntry(
                session_id=session.id,
                speaker_type="ai_interviewer",
                speaker_name=speaker_name,
                text=result["reply"],
                timestamp_ms=0,
            )
        )
        db.add(
            InterviewQuestion(
                session_id=session.id,
                interviewer_id=session.interviewer_id,
                question_text=result["reply"],
                category=session.interview_mode,
                difficulty=session.difficulty,
                context_source="opening_ai",
                order_index=1,
            )
        )
        session.conversational_state = "speaking"
        db.commit()
    return result


@router.post("/interviews/{session_id}/message")
async def send_interview_message(
    session_id: str,
    payload: InterviewMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user.id)
    if session.status == "completed":
        raise HTTPException(status_code=400, detail="Interview session has already ended.")

    history_rows = (
        db.query(TranscriptEntry)
        .filter(TranscriptEntry.session_id == session.id)
        .order_by(TranscriptEntry.created_at.asc())
        .all()
    )
    history = [
        {
            "role": "assistant" if row.speaker_type == "ai_interviewer" else "user",
            "content": row.text,
        }
        for row in history_rows
    ]

    db.add(
        TranscriptEntry(
            session_id=session.id,
            speaker_type="candidate",
            speaker_name=current_user.full_name,
            text=payload.text.strip(),
            was_interrupted=payload.was_interrupted,
        )
    )
    session.conversational_state = "thinking"
    db.commit()

    resume = db.get(Resume, session.resume_id) if session.resume_id else None
    jd = db.get(JobDescription, session.job_description_id) if session.job_description_id else None
    sys_prompt = build_interviewer_system_prompt(session, session.interviewer, resume, jd)
    speaker_name = session.interviewer.name if session.interviewer else "AI Interviewer"
    asked = [row.text for row in history_rows if row.speaker_type == "ai_interviewer"]
    if session.interview_mode == "group_discussion":
        peer = select_gd_peer(len(asked))
        sys_prompt = build_gd_peer_instruction(sys_prompt, peer, asked)
        speaker_name = f"{peer.display_name} ({peer.role_title})"
    elif session.is_panel_mode:
        agent = select_panel_agent(len(asked))
        sys_prompt = build_panel_agent_instruction(sys_prompt, agent, asked)
        speaker_name = f"{agent.display_name} ({agent.role_title})"

    result = await generate_ai_turn(sys_prompt, history, user_message=payload.text.strip())

    if result["reply"]:
        db.add(
            TranscriptEntry(
                session_id=session.id,
                speaker_type="ai_interviewer",
                speaker_name=speaker_name,
                text=result["reply"],
            )
        )
        q_count = db.query(InterviewQuestion).filter(InterviewQuestion.session_id == session.id).count()
        db.add(
            InterviewQuestion(
                session_id=session.id,
                interviewer_id=session.interviewer_id,
                question_text=result["reply"],
                category=session.interview_mode,
                difficulty=session.difficulty,
                context_source="adaptive_followup",
                order_index=q_count + 1,
            )
        )
        session.conversational_state = "speaking"
    else:
        session.conversational_state = "listening"
    db.commit()
    return result


@router.post("/interviews/{session_id}/next-round")
def advance_interview_round(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user.id)
    rounds = (
        db.query(InterviewRound)
        .filter(InterviewRound.session_id == session.id)
        .order_by(InterviewRound.round_number.asc())
        .all()
    )
    for r in rounds:
        r.status = "completed"

    next_num = (rounds[-1].round_number + 1) if rounds else 1
    round_sequence = [
        ("hr", "HR Screening", "HR Manager"),
        ("technical", "Technical Deep-Dive", "Technical Lead"),
        ("managerial", "Managerial & Final Bar", "Hiring Manager"),
    ]
    r_type, r_title, r_agent = round_sequence[(next_num - 1) % len(round_sequence)]
    new_round = InterviewRound(
        session_id=session.id,
        round_number=next_num,
        round_type=r_type,
        title=f"Round {next_num} — {r_title}",
        agent_role=r_agent,
        status="active",
    )
    session.interview_mode = r_type
    db.add(new_round)
    db.commit()
    db.refresh(new_round)
    return {
        "round_number": new_round.round_number,
        "round_type": new_round.round_type,
        "title": new_round.title,
        "agent_role": new_round.agent_role,
    }


@router.post("/interviews/{session_id}/end")
async def end_interview(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user.id)
    session.status = "completed"
    session.conversational_state = "idle"
    session.ended_at = datetime.now(timezone.utc)
    db.commit()

    await end_photorealistic_avatar_session(session.external_avatar_session_id)

    transcripts = (
        db.query(TranscriptEntry)
        .filter(TranscriptEntry.session_id == session.id)
        .order_by(TranscriptEntry.created_at.asc())
        .all()
    )
    eval_result = await generate_interview_evaluation(
        session,
        [
            {"speaker_type": t.speaker_type, "speaker_name": t.speaker_name, "text": t.text}
            for t in transcripts
        ],
    )

    if eval_result.get("evaluation") and not session.evaluation:
        ev = eval_result["evaluation"]
        record = InterviewEvaluation(
            session_id=session.id,
            overall_score=float(ev.get("overall_score", 0)),
            technical_score=float(ev.get("technical_score", 0)),
            communication_score=float(ev.get("communication_score", 0)),
            relevance_score=float(ev.get("relevance_score", 0)),
            problem_solving_score=float(ev.get("problem_solving_score", 0)),
            project_understanding_score=float(ev.get("project_understanding_score", 0)),
            strengths=ev.get("strengths", []),
            weaknesses=ev.get("weaknesses", []),
            missing_concepts=ev.get("missing_concepts", []),
            better_approaches=ev.get("better_approaches", []),
            recommended_topics=ev.get("recommended_topics", []),
            suggested_questions=ev.get("suggested_questions", []),
            summary=ev.get("summary", ""),
        )
        session.overall_score = record.overall_score
        db.add(record)
        db.commit()

    return {
        "session_id": session.id,
        "status": session.status,
        "evaluation_status": eval_result,
    }


@router.get("/interviews/{session_id}/transcripts", response_model=list[TranscriptEntryOut])
def get_transcripts(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_owned_session(db, session_id, current_user.id)
    return (
        db.query(TranscriptEntry)
        .filter(TranscriptEntry.session_id == session_id)
        .order_by(TranscriptEntry.created_at.asc())
        .all()
    )


@router.get("/interviews/{session_id}/questions", response_model=list[QuestionOut])
def get_questions(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_owned_session(db, session_id, current_user.id)
    return (
        db.query(InterviewQuestion)
        .filter(InterviewQuestion.session_id == session_id)
        .order_by(InterviewQuestion.order_index.asc())
        .all()
    )


@router.get("/interviews/{session_id}/evaluation", response_model=EvaluationOut)
def get_evaluation(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user.id)
    if not session.evaluation:
        raise HTTPException(status_code=404, detail="Evaluation not generated yet.")
    return session.evaluation


@router.post("/interviews/{session_id}/coach-hint")
async def get_live_coach_hint(
    session_id: str,
    payload: CoachHintRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = _get_owned_session(db, session_id, current_user.id)
    latest_q = (
        db.query(TranscriptEntry)
        .filter(
            TranscriptEntry.session_id == session.id,
            TranscriptEntry.speaker_type == "ai_interviewer",
        )
        .order_by(TranscriptEntry.created_at.desc())
        .first()
    )
    q_text = latest_q.text if latest_q else f"Opening {session.interview_mode} question for {session.target_role or 'Engineer'}"
    return await generate_coach_hint(session, q_text, payload.draft_text)


@router.post("/interviews/{session_id}/upgrade-answers")
async def upgrade_session_answers(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Rewrite candidate's actual spoken/typed answers into Staff/Executive-grade answers."""
    session = _get_owned_session(db, session_id, current_user.id)
    rows = (
        db.query(TranscriptEntry)
        .filter(TranscriptEntry.session_id == session.id)
        .order_by(TranscriptEntry.created_at.asc())
        .all()
    )

    pairs: list[dict[str, str]] = []
    last_q = f"Opening {session.interview_mode} prompt for {session.target_role or 'Engineer'}"
    for r in rows:
        if r.speaker_type == "ai_interviewer":
            last_q = r.text
        elif r.speaker_type == "candidate":
            pairs.append({"question": last_q, "candidate_answer": r.text})

    pairs = pairs[-4:]
    if not pairs:
        return {"rewrites": [], "provider": "none", "message": "No candidate answers found in this session."}

    serialized = "\n\n".join(
        f"Turn {idx + 1}:\nQuestion: {p['question']}\nCandidate Answer: {p['candidate_answer']}"
        for idx, p in enumerate(pairs)
    )
    sys_prompt = (
        "You are an Executive Interview Coach. For each Q&A turn below, return ONLY valid JSON: "
        '{"rewrites": [{"question": str, "candidate_answer": str, "executive_rewrite": str, "why_better": str}]}. '
        "Keep rewrites crisp, first-person, metric-driven, and realistic—never invent false job titles."
    )
    ai_res = await generate_ai_turn(sys_prompt, [], user_message=serialized[:8000])
    reply = (ai_res.get("reply") or "").strip()

    if reply:
        m = re.search(r"\{[\s\S]*\}", reply)
        if m:
            try:
                parsed = json.loads(m.group(0))
                if isinstance(parsed.get("rewrites"), list) and parsed["rewrites"]:
                    return {
                        "rewrites": parsed["rewrites"][:4],
                        "provider": ai_res.get("provider", "gemini"),
                    }
            except (json.JSONDecodeError, TypeError):
                pass

    # Clean deterministic fallback when LLM returns plain text or is offline
    fallback = [
        {
            "question": p["question"],
            "candidate_answer": p["candidate_answer"],
            "executive_rewrite": (
                f"To address that directly: {p['candidate_answer'].rstrip('.')}. "
                "Specifically, I isolated the primary bottleneck, evaluated alternative trade-offs, "
                "and validated the result against measurable latency and reliability targets."
            ),
            "why_better": "Adds crisp Problem -> Action -> Measurable Impact framing (STAR structure).",
        }
        for p in pairs
    ]
    return {"rewrites": fallback, "provider": ai_res.get("provider", "rubric_coach")}


def _get_owned_session(db: Session, session_id: str, user_id: str) -> InterviewSession:
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id, InterviewSession.user_id == user_id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    return session
