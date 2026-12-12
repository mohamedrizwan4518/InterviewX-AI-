from __future__ import annotations

import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.entities import (
    InterviewQuestion,
    InterviewRecording,
    InterviewSession,
    TranscriptEntry,
    User,
)

router = APIRouter(prefix="/interviews", tags=["Interview Replay & Recordings"])


@router.get("/{session_id}/replay")
def get_interview_replay(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")

    recording = (
        db.query(InterviewRecording)
        .filter(InterviewRecording.session_id == session.id, InterviewRecording.user_id == current_user.id)
        .first()
    )
    transcripts = (
        db.query(TranscriptEntry)
        .filter(TranscriptEntry.session_id == session.id)
        .order_by(TranscriptEntry.created_at.asc())
        .all()
    )
    questions = (
        db.query(InterviewQuestion)
        .filter(InterviewQuestion.session_id == session.id)
        .order_by(InterviewQuestion.order_index.asc())
        .all()
    )

    return {
        "session": {
            "id": session.id,
            "title": session.title,
            "interview_mode": session.interview_mode,
            "difficulty": session.difficulty,
            "language": session.language,
            "company_name": session.company_name,
            "status": session.status,
            "recording_consent": session.recording_consent,
            "overall_score": session.overall_score,
            "created_at": session.created_at.isoformat(),
        },
        "has_recording": bool(recording and Path(recording.file_path).exists()),
        "recording_meta": (
            {
                "mime_type": recording.mime_type,
                "size_bytes": recording.size_bytes,
                "retention_days": recording.retention_days,
                "created_at": recording.created_at.isoformat(),
            }
            if recording
            else None
        ),
        "transcripts": [
            {
                "id": t.id,
                "speaker_type": t.speaker_type,
                "speaker_name": t.speaker_name,
                "text": t.text,
                "timestamp_ms": t.timestamp_ms,
                "was_interrupted": t.was_interrupted,
                "created_at": t.created_at.isoformat(),
            }
            for t in transcripts
        ],
        "questions": [
            {
                "id": q.id,
                "question_text": q.question_text,
                "category": q.category,
                "difficulty": q.difficulty,
                "order_index": q.order_index,
            }
            for q in questions
        ],
        "evaluation": (
            {
                "overall_score": session.evaluation.overall_score,
                "technical_score": session.evaluation.technical_score,
                "communication_score": session.evaluation.communication_score,
                "relevance_score": session.evaluation.relevance_score,
                "problem_solving_score": session.evaluation.problem_solving_score,
                "project_understanding_score": session.evaluation.project_understanding_score,
                "strengths": session.evaluation.strengths,
                "weaknesses": session.evaluation.weaknesses,
                "missing_concepts": session.evaluation.missing_concepts,
                "better_approaches": session.evaluation.better_approaches,
                "recommended_topics": session.evaluation.recommended_topics,
                "summary": session.evaluation.summary,
            }
            if session.evaluation
            else None
        ),
    }


@router.post("/{session_id}/recording", status_code=status.HTTP_201_CREATED)
async def upload_recording(
    session_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = (
        db.query(InterviewSession)
        .filter(InterviewSession.id == session_id, InterviewSession.user_id == current_user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if not session.recording_consent:
        raise HTTPException(
            status_code=403,
            detail="Recording rejected: candidate did not grant explicit recording consent for this session.",
        )

    settings = get_settings()
    data = await file.read()
    max_bytes = 50 * 1024 * 1024
    if len(data) > max_bytes:
        raise HTTPException(status_code=413, detail="Recording exceeds 50 MB limit.")

    rec_dir = Path(settings.UPLOAD_DIR) / current_user.id / "recordings"
    rec_dir.mkdir(parents=True, exist_ok=True)
    dest = rec_dir / f"{session.id}-{uuid.uuid4().hex[:8]}.webm"
    dest.write_bytes(data)

    existing = db.query(InterviewRecording).filter(InterviewRecording.session_id == session.id).first()
    if existing:
        Path(existing.file_path).unlink(missing_ok=True)
        existing.file_path = str(dest)
        existing.size_bytes = len(data)
        existing.mime_type = file.content_type or "video/webm"
    else:
        db.add(
            InterviewRecording(
                session_id=session.id,
                user_id=current_user.id,
                file_path=str(dest),
                mime_type=file.content_type or "video/webm",
                size_bytes=len(data),
                retention_days=settings.RECORDING_RETENTION_DAYS,
            )
        )
    db.commit()
    return {"message": "Consent-authorized recording saved.", "size_bytes": len(data)}


@router.get("/{session_id}/recording")
def stream_recording(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = (
        db.query(InterviewRecording)
        .filter(InterviewRecording.session_id == session_id, InterviewRecording.user_id == current_user.id)
        .first()
    )
    if not rec or not Path(rec.file_path).exists():
        raise HTTPException(status_code=404, detail="Recording not found.")
    return FileResponse(rec.file_path, media_type=rec.mime_type)


@router.delete("/{session_id}/recording")
def delete_recording(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = (
        db.query(InterviewRecording)
        .filter(InterviewRecording.session_id == session_id, InterviewRecording.user_id == current_user.id)
        .first()
    )
    if not rec:
        raise HTTPException(status_code=404, detail="Recording not found.")
    Path(rec.file_path).unlink(missing_ok=True)
    db.delete(rec)
    db.commit()
    return {"message": "Recording permanently deleted."}
