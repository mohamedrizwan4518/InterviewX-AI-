from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class ResumeOut(BaseModel):
    id: str
    filename: str
    file_type: str
    parsed_data: dict[str, Any]
    completeness_score: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class JobDescriptionCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    company_name: str | None = Field(default=None, max_length=120)
    raw_text: str = Field(min_length=20, max_length=25000)


class JobDescriptionOut(BaseModel):
    id: str
    title: str
    company_name: str | None = None
    extracted_data: dict[str, Any]
    match_score: int
    missing_skills: list[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class CompanyOut(BaseModel):
    id: str
    name: str
    industry: str
    interview_style: str
    focus_areas: list[str]
    description: str

    model_config = {"from_attributes": True}
