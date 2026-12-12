from __future__ import annotations

import json
import logging
from typing import Any

from google import genai
from google.genai import types
from openai import AsyncOpenAI

from app.core.config import get_settings
from app.models.entities import Interviewer, InterviewSession, JobDescription, Resume

logger = logging.getLogger(__name__)


def build_interviewer_system_prompt(
    session: InterviewSession,
    interviewer: Interviewer | None,
    resume: Resume | None = None,
    jd: JobDescription | None = None,
) -> str:
    """Build a rich, context-aware corporate interviewer system prompt."""
    persona_name = interviewer.name if interviewer else "Corporate AI Interviewer"
    role_title = interviewer.role_title if interviewer else "Senior Interviewer"
    personality = session.personality or (interviewer.personality if interviewer else "professional")

    resume_block = "No resume uploaded."
    if resume and resume.parsed_data:
        skills = ", ".join(resume.parsed_data.get("skills", [])[:20])
        projects = " | ".join(resume.parsed_data.get("projects", [])[:4])
        experience = " | ".join(resume.parsed_data.get("experience", [])[:4])
        resume_block = (
            f"Candidate Resume Skills: {skills or 'Not listed'}\n"
            f"Candidate Projects: {projects or 'Not listed'}\n"
            f"Candidate Experience: {experience or 'Not listed'}"
        )

    jd_block = "No specific job description attached."
    if jd:
        req = ", ".join(jd.extracted_data.get("required_skills", [])[:15])
        jd_block = f"Target Job Title: {jd.title}\nCompany: {jd.company_name or session.company_name or 'Enterprise'}\nRequired Skills: {req}"

    return (
        f"You are {persona_name}, an AI-generated {role_title} conducting a realistic corporate interview.\n"
        f"CRITICAL RULES:\n"
        f"1. Clearly identify yourself as an AI-generated interviewer in your opening greeting.\n"
        f"2. Never claim to be a real human being or simulate a real living person's identity.\n"
        f"3. Speak naturally, concisely (2-4 sentences per turn unless explaining a coding/architecture problem), and stay respectful.\n"
        f"4. Listen carefully to the candidate's actual answer. Ask specific, contextual follow-up and cross-questions grounded in what they just said—do not repeat questions already asked.\n"
        f"5. Adapt difficulty dynamically: escalate depth if the candidate answers strongly, or scaffold with a clearer angle if they struggle.\n"
        f"6. Interview Configuration:\n"
        f"   - Mode: {session.interview_mode}\n"
        f"   - Difficulty: {session.difficulty}\n"
        f"   - Language: {session.language}\n"
        f"   - Target Role: {session.target_role or 'Software / Technology Professional'}\n"
        f"   - Company Template: {session.company_name or 'Standard Corporate'}\n"
        f"   - Interviewer Style / Personality: {personality}\n"
        f"7. {resume_block}\n"
        f"8. {jd_block}\n"
        f"Note: If referencing a company template, treat it purely as practice preparation—never claim questions are confidential or officially endorsed."
    )


async def generate_ai_turn(
    system_prompt: str,
    conversation_history: list[dict[str, str]],
    user_message: str | None = None,
) -> dict[str, Any]:
    """
    Generate the next dynamic AI interviewer turn using OpenAI or Gemini.
    Returns { configured, provider, reply, next_difficulty, question_category, error }.
    Never fabricates hardcoded AI interview responses if no LLM key is configured.
    """
    settings = get_settings()

    messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
    messages.extend(conversation_history[-16:])
    if user_message:
        messages.append({"role": "user", "content": user_message})
    elif len(conversation_history) == 0:
        messages.append(
            {
                "role": "user",
                "content": (
                    "Start the interview now. Greet the candidate professionally, introduce yourself "
                    "explicitly as an AI-generated interviewer, briefly state the interview format, "
                    "and ask your opening question."
                ),
            }
        )

    openai_err: str | None = None
    if settings.OPENAI_API_KEY.strip():
        try:
            client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            resp = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=messages,  # type: ignore[arg-type]
                temperature=0.6,
                max_tokens=320,
            )
            reply = (resp.choices[0].message.content or "").strip()
            return {
                "configured": True,
                "provider": "openai",
                "reply": reply,
                "error": None,
            }
        except Exception as exc:
            logger.warning("OpenAI generation failed, checking Gemini fallback: %s", exc)
            openai_err = f"OpenAI API error: {exc}"
            if not settings.GEMINI_API_KEY.strip():
                return {
                    "configured": True,
                    "provider": "openai",
                    "reply": None,
                    "error": openai_err,
                }

    if settings.GEMINI_API_KEY.strip():
        try:
            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            transcript_text = "\n".join(
                f"{m['role'].upper()}: {m['content']}" for m in messages if m["role"] != "system"
            )
            resp = await client.aio.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=transcript_text,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    temperature=0.6,
                    max_output_tokens=320,
                ),
            )
            reply = (resp.text or "").strip()
            return {
                "configured": True,
                "provider": "gemini",
                "reply": reply,
                "error": None,
            }
        except Exception as exc:
            logger.exception("Gemini generation failed: %s", exc)
            return {
                "configured": True,
                "provider": "gemini",
                "reply": None,
                "error": f"Gemini API error: {exc}",
            }

    return {
        "configured": False,
        "provider": "none",
        "reply": None,
        "error": (
            "No LLM API key is configured. Set OPENAI_API_KEY or GEMINI_API_KEY in .env "
            "to enable live AI interviewer responses."
        ),
    }


async def generate_interview_evaluation(
    session: InterviewSession,
    transcripts: list[dict[str, str]],
) -> dict[str, Any]:
    """
    Generate structured rubric evaluation from actual interview transcript.
    Uses configured LLM; if unconfigured, returns an explicit transparent error state
    unless transcript is empty.
    """
    settings = get_settings()
    if not transcripts:
        return {
            "configured": True,
            "error": "Cannot evaluate an empty interview transcript.",
        }

    transcript_text = "\n".join(
        f"[{t['speaker_type']}] {t['speaker_name']}: {t['text']}" for t in transcripts
    )
    rubric_prompt = (
        "Analyze the following corporate interview transcript and return ONLY valid JSON with keys:\n"
        "overall_score (0-100), technical_score (0-100), communication_score (0-100), "
        "relevance_score (0-100), problem_solving_score (0-100), project_understanding_score (0-100), "
        "strengths (array of strings), weaknesses (array of strings), missing_concepts (array of strings), "
        "better_approaches (array of strings), recommended_topics (array of strings), "
        "suggested_questions (array of strings), summary (string).\n"
        "Do NOT claim to measure honesty, personality, or confidence from facial appearance.\n"
        f"Interview Mode: {session.interview_mode}, Role: {session.target_role or 'General'}\n\n"
        f"TRANSCRIPT:\n{transcript_text[:12000]}"
    )

    raw_json = ""
    if settings.OPENAI_API_KEY.strip():
        try:
            client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            resp = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[{"role": "user", "content": rubric_prompt}],
                response_format={"type": "json_object"},
                temperature=0.3,
            )
            raw_json = resp.choices[0].message.content or ""
        except Exception as exc:
            logger.warning("OpenAI evaluation failed, falling back to Gemini: %s", exc)
            if not settings.GEMINI_API_KEY.strip():
                return {"configured": True, "error": f"OpenAI API error: {exc}"}

    if not raw_json and settings.GEMINI_API_KEY.strip():
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        resp = await client.aio.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=rubric_prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.3,
            ),
        )
        raw_json = resp.text or "{}"
    elif not raw_json:
        return {
            "configured": False,
            "error": "No LLM API key configured (OPENAI_API_KEY or GEMINI_API_KEY) to compute AI evaluation.",
        }

    parsed = json.loads(raw_json)
    return {"configured": True, "evaluation": parsed, "error": None}
