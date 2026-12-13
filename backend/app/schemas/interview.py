from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class InterviewerOut(BaseModel):
    id: str
    slug: str
    name: str
    role_title: str
    gender_presentation: str
    specialty: str
    personality: str
    interview_style: str
    voice_name: str
    accent: str
    avatar_provider: str
    provider_avatar_id: str | None = None
    provider_persona_id: str | None = None
    preview_video_url: str | None = None
    preview_image_url: str | None = None
    bio: str
    is_ai_generated: bool = True

    model_config = {"from_attributes": True}


class InterviewCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    interview_mode: str = Field(default="technical", max_length=64)
    difficulty: str = Field(default="intermediate", max_length=32)
    language: str = Field(default="English", max_length=32)
    duration_minutes: int = Field(default=30, ge=10, le=120)
    company_name: str | None = Field(default=None, max_length=120)
    target_role: str | None = Field(default=None, max_length=120)
    personality: str = Field(default="professional", max_length=64)
    interviewer_slug: str | None = None
    resume_id: str | None = None
    job_description_id: str | None = None
    recording_consent: bool = False
    is_panel_mode: bool = False


class InterviewSessionOut(BaseModel):
    id: str
    title: str
    interview_mode: str
    difficulty: str
    language: str
    duration_minutes: int
    company_name: str | None = None
    target_role: str | None = None
    personality: str
    status: str
    conversational_state: str
    recording_consent: bool
    is_panel_mode: bool
    external_avatar_session_id: str | None = None
    external_avatar_url: str | None = None
    overall_score: float | None = None
    started_at: datetime | None = None
    ended_at: datetime | None = None
    created_at: datetime
    interviewer: InterviewerOut | None = None

    model_config = {"from_attributes": True}


class TranscriptEntryOut(BaseModel):
    id: str
    speaker_type: str
    speaker_name: str
    text: str
    timestamp_ms: int
    was_interrupted: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class QuestionOut(BaseModel):
    id: str
    question_text: str
    category: str
    difficulty: str
    context_source: str
    order_index: int
    created_at: datetime

    model_config = {"from_attributes": True}


class EvaluationOut(BaseModel):
    id: str
    session_id: str
    overall_score: float
    technical_score: float
    communication_score: float
    relevance_score: float
    problem_solving_score: float
    project_understanding_score: float
    strengths: list[str]
    weaknesses: list[str]
    missing_concepts: list[str]
    better_approaches: list[str]
    recommended_topics: list[str]
    suggested_questions: list[str]
    summary: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AvatarSessionResponse(BaseModel):
    configured: bool
    provider: str
    mode: str
    session_id: str | None = None
    stream_url: str | None = None
    session_token: str | None = None
    avatar_id: str | None = None
    message: str
    required_env_vars: list[str] = Field(default_factory=list)


class RealtimeVoiceTokenResponse(BaseModel):
    configured: bool
    provider: str
    model: str | None = None
    ephemeral_token: str | None = None
    expires_at: Any | None = None
    message: str
    required_env_vars: list[str] = Field(default_factory=list)


class InterviewMessageRequest(BaseModel):
    text: str = Field(min_length=1, max_length=8000)
    was_interrupted: bool = False


class CoachHintRequest(BaseModel):
    draft_text: str = Field(default="", max_length=4000)
