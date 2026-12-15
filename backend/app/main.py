from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import admin, analytics, architecture, auth, billing, coach, coding, dashboard, interviews, replay, resumes
from app.core.config import get_settings
from app.database.seed import seed_initial_data
from app.database.session import Base, SessionLocal, engine
from app.services.retention import purge_expired_recordings
from app.websocket import interview_ws


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
        purge_expired_recordings(db)
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        description="Real-Time AI Corporate Interview Platform API",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.BACKEND_CORS_ORIGINS,
        allow_origin_regex=settings.BACKEND_CORS_ORIGIN_REGEX or None,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def maintenance_gate(request: Request, call_next):
        if get_settings().MAINTENANCE_MODE and request.url.path != "/health":
            return JSONResponse(
                status_code=503,
                content={
                    "detail": "InterviewX AI is temporarily closed for technical maintenance.",
                    "maintenance_mode": True,
                },
            )
        return await call_next(request)

    prefix = settings.API_V1_PREFIX
    app.include_router(auth.router, prefix=prefix)
    app.include_router(dashboard.router, prefix=prefix)
    app.include_router(resumes.router, prefix=prefix)
    app.include_router(interviews.router, prefix=prefix)
    app.include_router(replay.router, prefix=prefix)
    app.include_router(coding.router, prefix=prefix)
    app.include_router(analytics.router, prefix=prefix)
    app.include_router(architecture.router, prefix=prefix)
    app.include_router(coach.router, prefix=prefix)
    app.include_router(admin.router, prefix=prefix)
    app.include_router(billing.router, prefix=prefix)
    app.include_router(interview_ws.router)

    @app.get("/health")
    def health():
        return {"status": "ok", "service": settings.APP_NAME}

    return app


app = create_app()
