from __future__ import annotations

from collections import Counter

import pymupdf
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.database.session import get_db
from app.models.entities import InterviewEvaluation, InterviewSession, User

router = APIRouter(prefix="/analytics", tags=["Analytics & PDF Reports"])


@router.get("/overview")
def analytics_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.asc())
        .all()
    )
    completed = [s for s in sessions if s.status == "completed"]
    scored = [s for s in completed if s.evaluation is not None]

    mode_counts = Counter(s.interview_mode for s in sessions)
    difficulty_counts = Counter(s.difficulty for s in sessions)
    weak_counter: Counter[str] = Counter()
    for s in scored:
        if s.evaluation:
            for item in s.evaluation.missing_concepts + s.evaluation.weaknesses:
                weak_counter[item] += 1

    timeline = [
        {
            "session_id": s.id,
            "title": s.title,
            "date": s.created_at.strftime("%Y-%m-%d"),
            "mode": s.interview_mode,
            "overall": s.evaluation.overall_score if s.evaluation else 0,
            "technical": s.evaluation.technical_score if s.evaluation else 0,
            "communication": s.evaluation.communication_score if s.evaluation else 0,
            "problem_solving": s.evaluation.problem_solving_score if s.evaluation else 0,
        }
        for s in scored
    ]

    return {
        "total_sessions": len(sessions),
        "completed_sessions": len(completed),
        "completion_rate": round((len(completed) / len(sessions)) * 100, 1) if sessions else 0.0,
        "timeline": timeline,
        "mode_breakdown": [{"mode": k, "count": v} for k, v in mode_counts.items()],
        "difficulty_breakdown": [{"difficulty": k, "count": v} for k, v in difficulty_counts.items()],
        "top_weak_topics": [{"topic": k, "occurrences": v} for k, v in weak_counter.most_common(8)],
    }


@router.get("/sessions/{session_id}/report.pdf")
def download_session_pdf_report(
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

    ev: InterviewEvaluation | None = session.evaluation
    doc = pymupdf.open()
    page = doc.new_page(width=595, height=842)

    lines = [
        "INTERVIEWX AI — PERFORMANCE EVALUATION REPORT",
        "Tagline: Face the Interview. Master the Experience. Get Hired.",
        "",
        f"Candidate: {current_user.full_name} ({current_user.email})",
        f"Session Title: {session.title}",
        f"Mode: {session.interview_mode} | Difficulty: {session.difficulty} | Language: {session.language}",
        f"Company Template: {session.company_name or 'Standard Corporate'}",
        f"Date: {session.created_at.strftime('%Y-%m-%d %H:%M UTC')}",
        "",
    ]

    if ev:
        lines.extend(
            [
                f"OVERALL SCORE: {ev.overall_score}/100",
                f"- Technical Knowledge: {ev.technical_score}/100",
                f"- Communication Clarity: {ev.communication_score}/100",
                f"- Answer Relevance: {ev.relevance_score}/100",
                f"- Problem Solving: {ev.problem_solving_score}/100",
                f"- Project Understanding: {ev.project_understanding_score}/100",
                "",
                "EXECUTIVE SUMMARY:",
                ev.summary,
                "",
                "STRENGTHS:",
                *[f"  * {s}" for s in ev.strengths[:6]],
                "",
                "AREAS FOR IMPROVEMENT & MISSING CONCEPTS:",
                *[f"  * {w}" for w in (ev.weaknesses + ev.missing_concepts)[:8]],
                "",
                "RECOMMENDED STUDY TOPICS:",
                *[f"  * {t}" for t in ev.recommended_topics[:6]],
            ]
        )
    else:
        lines.append("Evaluation has not been generated for this session yet.")

    y = 50
    for raw_line in lines:
        wrapped = [raw_line[i : i + 88] for i in range(0, len(raw_line), 88)] or [""]
        for chunk in wrapped:
            if y > 790:
                page = doc.new_page(width=595, height=842)
                y = 50
            fontsize = 13 if raw_line.startswith("INTERVIEWX") else 10
            page.insert_text((45, y), chunk, fontsize=fontsize)
            y += 16

    pdf_bytes = doc.tobytes()
    doc.close()

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="interviewx-report-{session.id[:8]}.pdf"'},
    )
