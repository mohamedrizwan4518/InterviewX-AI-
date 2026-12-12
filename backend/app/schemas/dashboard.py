from __future__ import annotations

from typing import Any

from pydantic import BaseModel


class DashboardSummary(BaseModel):
    welcome_name: str
    target_role: str | None = None
    target_company: str | None = None
    total_interviews: int
    completed_interviews: int
    average_score: float
    technical_performance: float
    communication_performance: float
    weak_skill_areas: list[str]
    recommended_preparation: list[str]
    resume_status: dict[str, Any]
    job_match_overview: dict[str, Any] | None = None
    progress_series: list[dict[str, Any]]
    recent_interviews: list[dict[str, Any]]
    upcoming_sessions: list[dict[str, Any]]


class ProviderStatusItem(BaseModel):
    name: str
    category: str  # avatar | voice | llm | vector_db | cache
    configured: bool
    mode: str
    details: str
    required_env_vars: list[str]


class SystemProvidersStatus(BaseModel):
    avatar_providers: list[ProviderStatusItem]
    voice_and_llm_providers: list[ProviderStatusItem]
    active_avatar_provider: str | None = None
    active_llm_provider: str | None = None
    realtime_voice_ready: bool
    photorealistic_avatar_ready: bool
