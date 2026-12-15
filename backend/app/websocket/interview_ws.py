from __future__ import annotations

import json
import logging

import jwt
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.agents.panel_orchestrator import (
    build_gd_peer_instruction,
    build_panel_agent_instruction,
    select_gd_peer,
    select_panel_agent,
)
from app.ai.interviewer_engine import build_interviewer_system_prompt, generate_ai_turn
from app.core.config import get_settings
from app.core.security import decode_token
from app.database.session import SessionLocal
from app.services.redis_cache import cache_service
from app.services.vector_rag import retrieve_relevant_context
from app.models.entities import (
    InterviewQuestion,
    InterviewSession,
    JobDescription,
    Resume,
    TranscriptEntry,
    User,
)

logger = logging.getLogger(__name__)
router = APIRouter()

VALID_STATES = {"idle", "speaking", "listening", "thinking", "interrupted", "reconnecting"}


@router.websocket("/ws/interview/{session_id}")
async def interview_websocket(websocket: WebSocket, session_id: str, token: str = ""):
    """
    Real-time interview control plane over WebSocket.
    Handles:
      - state transitions (idle, speaking, listening, thinking, interrupted, reconnecting)
      - barge-in interruption events from candidate VAD
      - candidate utterance submission + dynamic AI reply + transcript persistence
    """
    if get_settings().MAINTENANCE_MODE:
        await websocket.close(code=1013)
        return
    if not token:
        await websocket.close(code=4401)
        return

    try:
        claims = decode_token(token)
        user_id = claims.get("sub")
        if claims.get("type") != "access" or not user_id:
            await websocket.close(code=4401)
            return
    except jwt.PyJWTError:
        await websocket.close(code=4401)
        return

    db: Session = SessionLocal()
    try:
        session = (
            db.query(InterviewSession)
            .filter(InterviewSession.id == session_id, InterviewSession.user_id == user_id)
            .first()
        )
        user = db.get(User, user_id)
        if not session or not user:
            await websocket.close(code=4404)
            return

        await websocket.accept()
        await websocket.send_json(
            {
                "type": "connected",
                "session_id": session.id,
                "state": session.conversational_state,
                "interviewer_name": session.interviewer.name if session.interviewer else "AI Interviewer",
            }
        )

        while True:
            raw = await websocket.receive_text()
            try:
                event = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_json({"type": "error", "message": "Invalid JSON payload."})
                continue

            event_type = event.get("type")

            if event_type in ("webrtc_offer", "webrtc_ice", "media_publish_status"):
                await websocket.send_json(
                    {
                        "type": f"{event_type}_ack",
                        "session_id": session.id,
                        "video_published": bool(event.get("video_published", False)),
                        "audio_published": bool(event.get("audio_published", False)),
                        "ice_state": event.get("ice_state", "connected"),
                    }
                )
                continue

            if event_type == "ping":
                await websocket.send_json({"type": "pong"})
                continue

            if event_type == "state_change":
                next_state = event.get("state", "idle")
                if next_state in VALID_STATES:
                    session.conversational_state = next_state
                    db.commit()
                    await websocket.send_json({"type": "state", "state": next_state})
                continue

            if event_type == "interrupt":
                session.conversational_state = "interrupted"
                db.commit()
                await websocket.send_json({"type": "state", "state": "interrupted"})
                session.conversational_state = "listening"
                db.commit()
                await websocket.send_json(
                    {
                        "type": "interrupted_ack",
                        "state": "listening",
                        "message": "AI interviewer yielded the floor to candidate.",
                    }
                )
                continue

            if event_type in ("candidate_utterance", "start_interview"):
                user_text = (event.get("text") or "").strip() if event_type == "candidate_utterance" else None
                if event_type == "candidate_utterance" and not user_text:
                    continue

                history_rows = (
                    db.query(TranscriptEntry)
                    .filter(TranscriptEntry.session_id == session.id)
                    .order_by(TranscriptEntry.created_at.asc())
                    .all()
                )

                if event_type == "start_interview" and history_rows:
                    await websocket.send_json({"type": "state", "state": "listening"})
                    continue

                history = [
                    {
                        "role": "assistant" if row.speaker_type == "ai_interviewer" else "user",
                        "content": row.text,
                    }
                    for row in history_rows
                ]

                if user_text:
                    cand_entry = TranscriptEntry(
                        session_id=session.id,
                        speaker_type="candidate",
                        speaker_name=user.full_name,
                        text=user_text,
                        timestamp_ms=int(event.get("timestamp_ms", 0)),
                        was_interrupted=bool(event.get("was_interrupted", False)),
                    )
                    db.add(cand_entry)
                    db.commit()
                    db.refresh(cand_entry)
                    await websocket.send_json(
                        {
                            "type": "transcript",
                            "entry": {
                                "id": cand_entry.id,
                                "speaker_type": cand_entry.speaker_type,
                                "speaker_name": cand_entry.speaker_name,
                                "text": cand_entry.text,
                                "timestamp_ms": cand_entry.timestamp_ms,
                                "was_interrupted": cand_entry.was_interrupted,
                                "created_at": cand_entry.created_at.isoformat(),
                            },
                        }
                    )

                session.conversational_state = "thinking"
                db.commit()
                await websocket.send_json({"type": "state", "state": "thinking"})

                resume = db.get(Resume, session.resume_id) if session.resume_id else None
                jd = db.get(JobDescription, session.job_description_id) if session.job_description_id else None
                sys_prompt = build_interviewer_system_prompt(session, session.interviewer, resume, jd)
                rag_snippets = await retrieve_relevant_context(
                    user_id=user.id,
                    query=user_text or session.title,
                    fallback_text=resume.raw_text if resume else "",
                    limit=2,
                )
                if rag_snippets:
                    sys_prompt += "\n\nRELEVANT RESUME CONTEXT (RAG):\n" + "\n---\n".join(rag_snippets)

                cache_service.set_json(
                    f"session_state:{session.id}",
                    {"state": "thinking", "turn_count": len(history_rows)},
                )
                speaker_name = session.interviewer.name if session.interviewer else "AI Interviewer"
                agent_role = session.interviewer.role_title if session.interviewer else "AI Interviewer"

                if session.interview_mode == "group_discussion":
                    asked = [r.text for r in history_rows if r.speaker_type == "ai_interviewer"]
                    gd_peer = select_gd_peer(len(asked))
                    sys_prompt = build_gd_peer_instruction(sys_prompt, gd_peer, asked)
                    speaker_name = f"{gd_peer.display_name} ({gd_peer.role_title})"
                    agent_role = gd_peer.role_title
                elif session.is_panel_mode:
                    asked = [
                        r.text for r in history_rows if r.speaker_type == "ai_interviewer"
                    ]
                    panel_agent = select_panel_agent(len(asked))
                    sys_prompt = build_panel_agent_instruction(sys_prompt, panel_agent, asked)
                    speaker_name = f"{panel_agent.display_name} ({panel_agent.role_title})"
                    agent_role = panel_agent.role_title

                ai_result = await generate_ai_turn(sys_prompt, history, user_message=user_text)

                if ai_result["reply"]:
                    ai_entry = TranscriptEntry(
                        session_id=session.id,
                        speaker_type="ai_interviewer",
                        speaker_name=speaker_name,
                        text=ai_result["reply"],
                        timestamp_ms=int(event.get("timestamp_ms", 0)),
                    )
                    db.add(ai_entry)
                    q_count = (
                        db.query(InterviewQuestion)
                        .filter(InterviewQuestion.session_id == session.id)
                        .count()
                    )
                    db.add(
                        InterviewQuestion(
                            session_id=session.id,
                            interviewer_id=session.interviewer_id,
                            question_text=ai_result["reply"],
                            category=session.interview_mode,
                            difficulty=session.difficulty,
                            context_source="panel_ws" if session.is_panel_mode else "ws_realtime",
                            order_index=q_count + 1,
                        )
                    )
                    session.conversational_state = "speaking"
                    db.commit()
                    db.refresh(ai_entry)

                    await websocket.send_json({"type": "state", "state": "speaking"})
                    await websocket.send_json(
                        {
                            "type": "ai_response",
                            "provider": ai_result["provider"],
                            "agent_role": agent_role,
                            "text": ai_result["reply"],
                            "entry": {
                                "id": ai_entry.id,
                                "speaker_type": ai_entry.speaker_type,
                                "speaker_name": ai_entry.speaker_name,
                                "text": ai_entry.text,
                                "timestamp_ms": ai_entry.timestamp_ms,
                                "was_interrupted": ai_entry.was_interrupted,
                                "created_at": ai_entry.created_at.isoformat(),
                            },
                        }
                    )
                else:
                    session.conversational_state = "idle"
                    db.commit()
                    await websocket.send_json({"type": "state", "state": "idle"})
                    await websocket.send_json(
                        {
                            "type": "provider_unconfigured",
                            "configured": ai_result["configured"],
                            "message": ai_result["error"],
                        }
                    )

    except WebSocketDisconnect:
        logger.info("WebSocket disconnected for session %s", session_id)
    finally:
        db.close()
