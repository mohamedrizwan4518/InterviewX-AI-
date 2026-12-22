from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[3]
ENV_FILE = ROOT_DIR / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE) if ENV_FILE.exists() else None,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "InterviewX AI"
    MAINTENANCE_MODE: bool = False
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"
    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_CORS_ORIGINS: list[str] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"]
    )
    BACKEND_CORS_ORIGIN_REGEX: str = r"^https://.*\.(pages\.dev|vercel\.app|trycloudflare\.com)$"

    # Security
    SECRET_KEY: str = "dev-only-change-in-production-interviewx-ai-secret-key-64chars"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ALGORITHM: str = "HS256"

    # Database & Cache
    DATABASE_URL: str = "sqlite:///./interviewx.db"
    REDIS_URL: str = "redis://localhost:6379/0"
    QDRANT_URL: str = "http://localhost:6333"

    # AI / Voice Providers (Backend Only)
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    OPENAI_REALTIME_MODEL: str = "gpt-4o-realtime-preview"

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"

    # Photorealistic Avatar Providers (Backend Only)
    PREFERRED_AVATAR_PROVIDER: str = "tavus"

    TAVUS_API_KEY: str = ""
    TAVUS_DEFAULT_PERSONA_ID: str = ""
    TAVUS_MALE_HR_REPLICA_ID: str = ""
    TAVUS_MALE_TECH_REPLICA_ID: str = ""
    TAVUS_FEMALE_HR_REPLICA_ID: str = ""
    TAVUS_FEMALE_TECH_REPLICA_ID: str = ""

    LIVEAVATAR_API_KEY: str = ""
    LIVEAVATAR_MODE: str = "LITE"
    LIVEAVATAR_SANDBOX: bool = True
    LIVEAVATAR_DEFAULT_AVATAR_ID: str = ""

    SIMLI_API_KEY: str = ""
    SIMLI_DEFAULT_FACE_ID: str = ""

    # Uploads & Retention
    MAX_RESUME_SIZE_MB: int = 10
    UPLOAD_DIR: str = "./uploads"
    RECORDING_RETENTION_DAYS: int = 30
    CODE_SANDBOX_URL: str = "http://127.0.0.1:8090"

    # Admin Seed (Optional; override password in production .env)
    ADMIN_EMAIL: str = "admin@interviewx.ai"
    ADMIN_PASSWORD: str = "AdminInterviewX@2026"

    # INR Payments & Bank Settlement (Disabled during Free Launch; enable later when ready)
    BILLING_ENABLED: bool = False
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""
    MERCHANT_UPI_ID: str = ""
    MERCHANT_NAME: str = "InterviewX AI"

    # Optional Production Transactional Email (SMTP)
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = ""
    SMTP_USE_TLS: bool = True

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors(cls, v: Any) -> list[str]:
        if isinstance(v, str):
            if v.startswith("["):
                return json.loads(v)
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        return v


@lru_cache
def get_settings() -> Settings:
    return Settings()
