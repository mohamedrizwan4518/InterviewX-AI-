from __future__ import annotations

import json
import logging
import time
from typing import Any

from google import genai
from google.genai import types
from openai import AsyncOpenAI

from app.core.config import get_settings
from app.models.entities import Interviewer, InterviewSession, JobDescription, Resume

logger = logging.getLogger(__name__)
_openai_quota_blocked_until: float = 0.0


def _can_try_openai(api_key: str) -> bool:
    return bool(api_key.strip()) and time.monotonic() >= _openai_quota_blocked_until


def _note_openai_failure(exc: Exception) -> None:
    global _openai_quota_blocked_until
    msg = str(exc).lower()
    if "429" in msg or "insufficient_quota" in msg or "credit_balance_exhausted" in msg:
        _openai_quota_blocked_until = time.monotonic() + 600.0


async def generate_structured_json(
    prompt: str,
    system_instruction: str = "Respond ONLY with valid JSON.",
    temperature: float = 0.4,
    max_tokens: int = 900,
) -> tuple[dict[str, Any] | None, str | None]:
    """Shared OpenAI -> Gemini JSON generator used across evaluation, coaching, and drills."""
    settings = get_settings()
    if not settings.OPENAI_API_KEY.strip() and not settings.GEMINI_API_KEY.strip():
        return None, "No LLM API key configured (OPENAI_API_KEY or GEMINI_API_KEY)."

    raw_json = ""
    if _can_try_openai(settings.OPENAI_API_KEY):
        try:
            client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            resp = await client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=[
                    {"role": "system", "content": system_instruction},
                    {"role": "user", "content": prompt},
                ],
                response_format={"type": "json_object"},
                temperature=temperature,
                max_tokens=max_tokens,
            )
            raw_json = resp.choices[0].message.content or ""
        except Exception as exc:
            _note_openai_failure(exc)
            logger.warning("OpenAI JSON generation failed, checking Gemini fallback: %s", exc)
            if not settings.GEMINI_API_KEY.strip():
                return None, f"OpenAI API error: {exc}"

    if not raw_json and settings.GEMINI_API_KEY.strip():
        try:
            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            resp = await client.aio.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                    temperature=temperature,
                    max_output_tokens=max_tokens,
                ),
            )
            raw_json = resp.text or "{}"
        except Exception as exc:
            logger.exception("Gemini JSON generation failed: %s", exc)
            return None, f"Gemini API error: {exc}"

    try:
        return json.loads(raw_json), None
    except json.JSONDecodeError as exc:
        return None, f"Invalid JSON returned by LLM: {exc}"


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

    resume_block = "No uploaded resume file."
    if resume and resume.parsed_data:
        skills = ", ".join(resume.parsed_data.get("skills", [])[:20])
        projects = " | ".join(resume.parsed_data.get("projects", [])[:5])
        experience = " | ".join(resume.parsed_data.get("experience", [])[:5])
        certs = " | ".join(resume.parsed_data.get("certifications", [])[:5])
        edu = " | ".join(resume.parsed_data.get("education", [])[:4])
        resume_block = (
            f"Resume Skills: {skills or 'Not listed'}\n"
            f"Resume Education: {edu or 'Not listed'}\n"
            f"Resume Projects: {projects or 'Not listed'}\n"
            f"Resume Experience/Internships: {experience or 'Not listed'}\n"
            f"Resume Certifications: {certs or 'Not listed'}"
        )

    dossier_block = "No extended candidate dossier saved."
    cand = getattr(session, "user", None)
    if cand:
        prof = getattr(cand, "profile", None)
        d = getattr(cand, "dossier", None)
        parts: list[str] = [f"Candidate Name: {cand.full_name}"]
        if prof:
            if prof.headline:
                parts.append(f"Headline: {prof.headline}")
            if prof.experience_years:
                parts.append(f"Years of Experience: {prof.experience_years}")
            if prof.bio:
                parts.append(f"Summary / Bio: {prof.bio[:400]}")
        if d:
            if d.location:
                parts.append(f"Location: {d.location}")
            if d.career_goal:
                parts.append(f"Career Goal: {d.career_goal[:300]}")
            if d.skills:
                parts.append(f"Profile Skills: {', '.join(d.skills[:30])}")
            if d.education:
                edu_str = "; ".join(
                    f"{e.get('degree', '')} in {e.get('field_of_study', '')} at {e.get('institution', '')} ({e.get('year', '')} {e.get('grade', '')})".strip()
                    for e in d.education[:4]
                )
                parts.append(f"Education: {edu_str}")
            if d.experience:
                exp_str = "; ".join(
                    f"[{e.get('kind', 'Experience')}] {e.get('role', '')} at {e.get('company', '')} ({e.get('duration', '')}): {e.get('highlights', '')[:180]}"
                    for e in d.experience[:5]
                )
                parts.append(f"Work & Internships: {exp_str}")
            if d.projects:
                proj_str = "; ".join(
                    f"{p.get('name', '')} [{p.get('tech_stack', '')}]: {p.get('description', '')[:180]}"
                    for p in d.projects[:5]
                )
                parts.append(f"Candidate Projects: {proj_str}")
            if d.certifications:
                cert_str = "; ".join(
                    f"{c.get('name', '')} ({c.get('issuer', '')} {c.get('year', '')})".strip()
                    for c in d.certifications[:6]
                )
                parts.append(f"Certifications: {cert_str}")
            if d.achievements:
                parts.append(f"Achievements & Awards: {' | '.join(d.achievements[:6])}")
            if d.languages_spoken:
                parts.append(f"Languages Spoken: {', '.join(d.languages_spoken)}")
        dossier_block = "\n   ".join(parts)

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
        f"4. Listen carefully to the candidate's actual answer. Ask specific, contextual follow-up and cross-questions grounded in what they just said AND their saved Projects, Education, Certifications, Experience/Internships, and Skills—do not repeat questions already asked.\n"
        f"5. Adapt difficulty dynamically: escalate depth if the candidate answers strongly, or scaffold with a clearer angle if they struggle.\n"
        f"6. Interview Configuration:\n"
        f"   - Mode: {session.interview_mode}\n"
        f"   - Difficulty: {session.difficulty}\n"
        f"   - Language: {session.language}\n"
        f"   - Target Role: {session.target_role or 'Software / Technology Professional'}\n"
        f"   - Company Template: {session.company_name or 'Standard Corporate'}\n"
        f"   - Interviewer Style / Personality: {personality}\n"
        f"7. CANDIDATE FULL PROFILE (USE FOR PERSONALIZED QUESTIONS):\n   {dossier_block}\n"
        f"8. UPLOADED RESUME EXTRACT:\n   {resume_block}\n"
        f"9. TARGET JOB DESCRIPTION:\n   {jd_block}\n"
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
    if _can_try_openai(settings.OPENAI_API_KEY):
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
            _note_openai_failure(exc)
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

    parsed, err = await generate_structured_json(rubric_prompt, temperature=0.3, max_tokens=1100)
    if err or not parsed:
        configured = not (err or "").startswith("No LLM API key")
        return {"configured": configured, "error": err or "Evaluation failed."}
    return {"configured": True, "evaluation": parsed, "error": None}


async def generate_coach_hint(
    session: InterviewSession,
    latest_question: str,
    draft_text: str = "",
) -> dict[str, Any]:
    """Generate a concise tactical hint without spoiling the verbatim interview answer."""
    prompt = (
        "You are a silent executive interview whisper-coach helping a candidate mid-interview. "
        "Give a crisp tactical hint—never write a full script for them to read verbatim. "
        "Return ONLY valid JSON with keys: "
        "framework (string, e.g. 'STAR', 'Trade-Off Matrix', or 'Complexity First'), "
        "key_angles (array of 3 short bullet strings), "
        "caution (string: 1 common pitfall to avoid).\n"
        f"Interview Mode: {session.interview_mode} | Role: {session.target_role or 'Engineer'}\n"
        f"Latest Interviewer Question: {latest_question[:1000]}\n"
        f"Candidate Draft Notes So Far: {draft_text[:1000] or '(none yet)'}"
    )
    parsed, err = await generate_structured_json(prompt, temperature=0.4, max_tokens=420)
    if err or not parsed:
        return {"configured": False, "error": err or "Could not generate hint."}
    return {"configured": True, **parsed}
