from __future__ import annotations

import logging
from typing import Any

import httpx

from app.core.config import get_settings
from app.models.entities import Interviewer, InterviewSession
from app.schemas.interview import AvatarSessionResponse, RealtimeVoiceTokenResponse
from app.services.redis_cache import cache_service

logger = logging.getLogger(__name__)


async def _get_or_create_interviewer_persona(
    client: httpx.AsyncClient,
    headers: dict[str, str],
    interviewer: Interviewer | None,
    replica_id: str | None,
) -> str | None:
    """Ensure Tavus uses a dedicated InterviewX AI interviewer persona matched to the host's replica."""
    slug = interviewer.slug if interviewer else "corporate-host"
    cache_key = f"tavus:interviewx_persona:{slug}:{replica_id or 'default'}"
    cached = cache_service.get_json(cache_key)
    if cached and cached.get("persona_id"):
        return str(cached["persona_id"])

    target_name = f"InterviewX AI - {slug}"
    try:
        per_resp = await client.get("https://tavusapi.com/v2/personas?limit=50", headers=headers)
        if per_resp.status_code < 400:
            for item in per_resp.json().get("data", []):
                if item.get("persona_name") == target_name and item.get("persona_id"):
                    pid = str(item["persona_id"])
                    cache_service.set_json(cache_key, {"persona_id": pid}, ttl_seconds=3600)
                    return pid
    except httpx.HTTPError:
        pass

    role_name = interviewer.name if interviewer else "Corporate AI Interviewer"
    role_title = interviewer.role_title if interviewer else "Senior Interviewer"
    specialty = interviewer.specialty if interviewer else "Technical & Behavioral Evaluation"
    create_payload: dict[str, Any] = {
        "persona_name": target_name,
        "system_prompt": (
            f"You are {role_name}, an AI-generated {role_title} at InterviewX AI specializing in {specialty}. "
            "Conduct a realistic, respectful corporate interview. Clearly acknowledge you are AI-generated when greeting, "
            "listen closely to the candidate's answers, and ask incisive contextual follow-up questions."
        ),
        "layers": {"tts": {"tts_engine": "tavus-auto"}},
    }
    if replica_id:
        create_payload["default_replica_id"] = replica_id

    try:
        cr_resp = await client.post("https://tavusapi.com/v2/personas", headers=headers, json=create_payload)
        if cr_resp.status_code < 400:
            pid = cr_resp.json().get("persona_id")
            if pid:
                cache_service.set_json(cache_key, {"persona_id": pid}, ttl_seconds=3600)
                return str(pid)
    except httpx.HTTPError:
        pass
    return None


async def create_photorealistic_avatar_session(
    session: InterviewSession,
    interviewer: Interviewer | None,
    conversational_context: str,
) -> AvatarSessionResponse:
    """
    Create a real-time photorealistic streaming avatar session using verified provider APIs.
    Never substitutes fake video or static portraits if credentials are absent.
    """
    settings = get_settings()
    provider = (
        interviewer.avatar_provider if interviewer and interviewer.avatar_provider else settings.PREFERRED_AVATAR_PROVIDER
    ).lower()

    # Check preferred provider first, then fall back to any configured photorealistic provider
    if provider == "tavus" and settings.TAVUS_API_KEY.strip():
        return await _start_tavus_cvi(session, interviewer, conversational_context)
    if provider == "liveavatar" and settings.LIVEAVATAR_API_KEY.strip():
        return await _start_liveavatar_session(session, interviewer)
    if provider == "simli" and settings.SIMLI_API_KEY.strip():
        return await _start_simli_session(session, interviewer)

    # Secondary check across all supported avatar providers
    if settings.TAVUS_API_KEY.strip():
        return await _start_tavus_cvi(session, interviewer, conversational_context)
    if settings.LIVEAVATAR_API_KEY.strip():
        return await _start_liveavatar_session(session, interviewer)
    if settings.SIMLI_API_KEY.strip():
        return await _start_simli_session(session, interviewer)

    return AvatarSessionResponse(
        configured=False,
        provider=provider,
        mode="unconfigured",
        message=(
            "No photorealistic streaming avatar API key is configured on the server. "
            "Configure TAVUS_API_KEY, LIVEAVATAR_API_KEY, or SIMLI_API_KEY in .env to stream a real human avatar."
        ),
        required_env_vars=[
            "TAVUS_API_KEY",
            "LIVEAVATAR_API_KEY",
            "SIMLI_API_KEY",
        ],
    )


async def _start_tavus_cvi(
    session: InterviewSession,
    interviewer: Interviewer | None,
    conversational_context: str,
) -> AvatarSessionResponse:
    settings = get_settings()
    headers = {
        "Content-Type": "application/json",
        "x-api-key": settings.TAVUS_API_KEY,
    }
    replica_id = (
        (interviewer.provider_avatar_id if interviewer else None)
        or settings.TAVUS_MALE_TECH_REPLICA_ID
        or settings.TAVUS_FEMALE_HR_REPLICA_ID
        or settings.TAVUS_MALE_HR_REPLICA_ID
        or settings.TAVUS_FEMALE_TECH_REPLICA_ID
    )
    persona_id = (
        (interviewer.provider_persona_id if interviewer else None)
        or settings.TAVUS_DEFAULT_PERSONA_ID
    )

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            # Auto-discover ready stock replica & persona if user only configured TAVUS_API_KEY
            if not replica_id:
                rep_resp = await client.get(
                    "https://tavusapi.com/v2/replicas?verbose=true&limit=20",
                    headers=headers,
                )
                if rep_resp.status_code < 400:
                    items = rep_resp.json().get("data", [])
                    ready = [r for r in items if r.get("status") in ("ready", "completed", None)]
                    chosen = ready[0] if ready else (items[0] if items else None)
                    if chosen:
                        replica_id = chosen.get("replica_id")

            if not persona_id:
                persona_id = await _get_or_create_interviewer_persona(
                    client, headers, interviewer, replica_id
                )

            if not replica_id and not persona_id:
                return AvatarSessionResponse(
                    configured=False,
                    provider="tavus",
                    mode="missing_replica_or_persona",
                    message=(
                        "TAVUS_API_KEY is set, but no Replicas/Faces or Personas/PALs were found on your Tavus account. "
                        "Create a PAL in Tavus or set TAVUS_DEFAULT_PERSONA_ID and TAVUS_MALE_TECH_REPLICA_ID in .env."
                    ),
                    required_env_vars=["TAVUS_DEFAULT_PERSONA_ID", "TAVUS_MALE_TECH_REPLICA_ID"],
                )

            host_name = interviewer.name if interviewer else "your AI interviewer"
            host_role = interviewer.role_title if interviewer else "Corporate Interviewer"
            greeting = (
                f"Hello! I am {host_name}, your AI-generated {host_role} at InterviewX AI. "
                f"Welcome to your {session.interview_mode.replace('_', ' ')} session. "
                "To get started, could you briefly introduce yourself?"
            )
            payload: dict[str, Any] = {
                "conversation_name": f"InterviewX AI - {session.title}",
                "conversational_context": conversational_context[:4000],
                "custom_greeting": greeting,
                "properties": {
                    "max_call_duration": session.duration_minutes * 60,
                    "enable_recording": bool(session.recording_consent),
                },
            }
            if replica_id:
                payload["replica_id"] = replica_id
            if persona_id:
                payload["persona_id"] = persona_id

            resp = await client.post(
                "https://tavusapi.com/v2/conversations",
                headers=headers,
                json=payload,
            )
            if resp.status_code >= 400:
                logger.warning("Tavus API error %s: %s", resp.status_code, resp.text)
                return AvatarSessionResponse(
                    configured=True,
                    provider="tavus",
                    mode="error",
                    message=f"Tavus CVI API returned {resp.status_code}: {resp.text[:250]}",
                )
            data = resp.json()
            return AvatarSessionResponse(
                configured=True,
                provider="tavus",
                mode="webrtc_daily",
                session_id=data.get("conversation_id"),
                stream_url=data.get("conversation_url"),
                avatar_id=replica_id,
                message="Tavus CVI real-time WebRTC room ready.",
            )
    except httpx.HTTPError as exc:
        logger.warning("Tavus connection error: %s", exc)
        return AvatarSessionResponse(
            configured=True,
            provider="tavus",
            mode="network_error",
            message=f"Unable to reach Tavus CVI API: {exc}",
        )


async def _start_liveavatar_session(
    session: InterviewSession,
    interviewer: Interviewer | None,
) -> AvatarSessionResponse:
    settings = get_settings()
    avatar_id = (
        (interviewer.provider_avatar_id if interviewer else None)
        or settings.LIVEAVATAR_DEFAULT_AVATAR_ID
    )
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            if not avatar_id:
                av_resp = await client.get(
                    "https://api.liveavatar.com/v1/avatars",
                    headers={"X-API-KEY": settings.LIVEAVATAR_API_KEY},
                )
                if av_resp.status_code < 400:
                    items = av_resp.json().get("data", [])
                    if isinstance(items, list) and items:
                        avatar_id = items[0].get("avatar_id") or items[0].get("id")

            if not avatar_id:
                return AvatarSessionResponse(
                    configured=False,
                    provider="liveavatar",
                    mode="missing_avatar_id",
                    message="LIVEAVATAR_API_KEY is set, but no avatars were found. Set LIVEAVATAR_DEFAULT_AVATAR_ID in .env.",
                    required_env_vars=["LIVEAVATAR_DEFAULT_AVATAR_ID"],
                )

            payload = {
                "avatar_id": avatar_id,
                "mode": settings.LIVEAVATAR_MODE,
                "is_sandbox": settings.LIVEAVATAR_SANDBOX,
            }
            resp = await client.post(
                "https://api.liveavatar.com/v1/sessions/token",
                headers={
                    "Content-Type": "application/json",
                    "X-API-KEY": settings.LIVEAVATAR_API_KEY,
                },
                json=payload,
            )
            if resp.status_code >= 400:
                logger.warning("LiveAvatar API error %s: %s", resp.status_code, resp.text)
                return AvatarSessionResponse(
                    configured=True,
                    provider="liveavatar",
                    mode="error",
                    message=f"LiveAvatar API returned {resp.status_code}: {resp.text[:250]}",
                )
            data = resp.json()
            token_data = data.get("data", data)
            return AvatarSessionResponse(
                configured=True,
                provider="liveavatar",
                mode=f"webrtc_{settings.LIVEAVATAR_MODE.lower()}",
                session_id=token_data.get("session_id"),
                session_token=token_data.get("session_token"),
                avatar_id=avatar_id,
                message="HeyGen LiveAvatar session token minted.",
            )
    except httpx.HTTPError as exc:
        logger.warning("LiveAvatar connection error: %s", exc)
        return AvatarSessionResponse(
            configured=True,
            provider="liveavatar",
            mode="network_error",
            message=f"Unable to reach LiveAvatar API: {exc}",
        )


async def _start_simli_session(
    session: InterviewSession,
    interviewer: Interviewer | None,
) -> AvatarSessionResponse:
    settings = get_settings()
    face_id = (
        (interviewer.provider_avatar_id if interviewer else None)
        or settings.SIMLI_DEFAULT_FACE_ID
        or "14c60d62-6ebf-424d-b626-1f4f91c33b04"
    )

    payload = {
        "faceId": face_id,
        "maxSessionLength": session.duration_minutes * 60,
        "maxIdleTime": 180,
    }
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                "https://api.simli.ai/compose/token",
                headers={
                    "Content-Type": "application/json",
                    "x-simli-api-key": settings.SIMLI_API_KEY,
                },
                json=payload,
            )
            if resp.status_code >= 400:
                logger.warning("Simli API error %s: %s", resp.status_code, resp.text)
                return AvatarSessionResponse(
                    configured=True,
                    provider="simli",
                    mode="error",
                    message=f"Simli API returned {resp.status_code}: {resp.text[:250]}",
                )
            data = resp.json()
            return AvatarSessionResponse(
                configured=True,
                provider="simli",
                mode="webrtc_simli",
                session_token=data.get("session_token"),
                avatar_id=face_id,
                message="Simli WebRTC avatar session token minted.",
            )
    except httpx.HTTPError as exc:
        logger.warning("Simli connection error: %s", exc)
        return AvatarSessionResponse(
            configured=True,
            provider="simli",
            mode="network_error",
            message=f"Unable to reach Simli API: {exc}",
        )


async def create_openai_realtime_client_secret(
    instructions: str,
    voice: str = "marin",
) -> RealtimeVoiceTokenResponse:
    """
    Mint an ephemeral WebRTC client secret via OpenAI Realtime API:
    POST https://api.openai.com/v1/realtime/client_secrets
    """
    settings = get_settings()
    if not settings.OPENAI_API_KEY.strip():
        return RealtimeVoiceTokenResponse(
            configured=False,
            provider="openai_realtime",
            message="OPENAI_API_KEY is not configured in backend .env.",
            required_env_vars=["OPENAI_API_KEY"],
        )

    payload = {
        "session": {
            "type": "realtime",
            "model": settings.OPENAI_REALTIME_MODEL,
            "audio": {
                "output": {
                    "voice": voice,
                }
            },
            "instructions": instructions,
        }
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(
            "https://api.openai.com/v1/realtime/client_secrets",
            headers={
                "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        if resp.status_code >= 400:
            logger.warning("OpenAI Realtime client_secrets error %s: %s", resp.status_code, resp.text)
            return RealtimeVoiceTokenResponse(
                configured=True,
                provider="openai_realtime",
                model=settings.OPENAI_REALTIME_MODEL,
                message=f"OpenAI Realtime API returned {resp.status_code}: {resp.text[:250]}",
            )
        data = resp.json()
        return RealtimeVoiceTokenResponse(
            configured=True,
            provider="openai_realtime",
            model=settings.OPENAI_REALTIME_MODEL,
            ephemeral_token=data.get("value"),
            expires_at=data.get("expires_at"),
            message="Ephemeral OpenAI Realtime WebRTC token created.",
        )


async def end_photorealistic_avatar_session(conversation_id: str | None) -> None:
    """End an active Tavus conversation cleanly so session minutes are not wasted."""
    if not conversation_id:
        return
    settings = get_settings()
    if not settings.TAVUS_API_KEY.strip():
        return
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            await client.post(
                f"https://tavusapi.com/v2/conversations/{conversation_id}/end",
                headers={"x-api-key": settings.TAVUS_API_KEY},
            )
    except httpx.HTTPError as exc:
        logger.warning("Failed to end Tavus conversation %s: %s", conversation_id, exc)
