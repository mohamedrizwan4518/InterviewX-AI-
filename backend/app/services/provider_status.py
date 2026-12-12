from __future__ import annotations

from app.core.config import get_settings
from app.schemas.dashboard import ProviderStatusItem, SystemProvidersStatus


def get_system_providers_status() -> SystemProvidersStatus:
    """Return honest, real-time configuration status for all AI, voice, and avatar providers."""
    settings = get_settings()

    tavus_ready = bool(settings.TAVUS_API_KEY.strip())
    liveavatar_ready = bool(settings.LIVEAVATAR_API_KEY.strip())
    simli_ready = bool(settings.SIMLI_API_KEY.strip())

    openai_ready = bool(settings.OPENAI_API_KEY.strip())
    gemini_ready = bool(settings.GEMINI_API_KEY.strip())

    avatar_providers = [
        ProviderStatusItem(
            name="Tavus CVI",
            category="avatar",
            configured=tavus_ready,
            mode="WebRTC via Daily (Full Conversational Video)",
            details=(
                "Configured for photorealistic real-time CVI streams via POST https://tavusapi.com/v2/conversations."
                if tavus_ready
                else "Requires TAVUS_API_KEY (and optional replica/persona IDs) in backend .env."
            ),
            required_env_vars=["TAVUS_API_KEY", "TAVUS_DEFAULT_PERSONA_ID"],
        ),
        ProviderStatusItem(
            name="HeyGen LiveAvatar",
            category="avatar",
            configured=liveavatar_ready,
            mode=f"WebRTC ({settings.LIVEAVATAR_MODE} mode)",
            details=(
                "Configured for LiveAvatar session token minting via POST https://api.liveavatar.com/v1/sessions/token."
                if liveavatar_ready
                else "Requires LIVEAVATAR_API_KEY and LIVEAVATAR_DEFAULT_AVATAR_ID in backend .env."
            ),
            required_env_vars=["LIVEAVATAR_API_KEY", "LIVEAVATAR_DEFAULT_AVATAR_ID"],
        ),
        ProviderStatusItem(
            name="Simli",
            category="avatar",
            configured=simli_ready,
            mode="WebRTC Audio-to-Video Lip Sync",
            details=(
                "Configured for low-latency WebRTC lip-sync via POST https://api.simli.ai/compose/token."
                if simli_ready
                else "Requires SIMLI_API_KEY and SIMLI_DEFAULT_FACE_ID in backend .env."
            ),
            required_env_vars=["SIMLI_API_KEY", "SIMLI_DEFAULT_FACE_ID"],
        ),
    ]

    voice_and_llm_providers = [
        ProviderStatusItem(
            name="OpenAI Realtime & Chat",
            category="voice_llm",
            configured=openai_ready,
            mode="WebRTC Ephemeral Token + Chat Completions",
            details=(
                f"Configured with chat model '{settings.OPENAI_MODEL}' and realtime model '{settings.OPENAI_REALTIME_MODEL}'."
                if openai_ready
                else "Requires OPENAI_API_KEY in backend .env for OpenAI Realtime WebRTC and dynamic questioning."
            ),
            required_env_vars=["OPENAI_API_KEY"],
        ),
        ProviderStatusItem(
            name="Google Gemini (google-genai)",
            category="voice_llm",
            configured=gemini_ready,
            mode="Gemini Standard & Live WebSocket API",
            details=(
                f"Configured with model '{settings.GEMINI_MODEL}' via official google-genai SDK."
                if gemini_ready
                else "Requires GEMINI_API_KEY in backend .env for Gemini Live / dynamic evaluation."
            ),
            required_env_vars=["GEMINI_API_KEY"],
        ),
    ]

    active_avatar = None
    preferred = settings.PREFERRED_AVATAR_PROVIDER.lower()
    provider_map = {
        "tavus": tavus_ready,
        "liveavatar": liveavatar_ready,
        "simli": simli_ready,
    }
    if provider_map.get(preferred):
        active_avatar = preferred
    else:
        for key, ready in provider_map.items():
            if ready:
                active_avatar = key
                break

    active_llm = "openai" if openai_ready else ("gemini" if gemini_ready else None)

    return SystemProvidersStatus(
        avatar_providers=avatar_providers,
        voice_and_llm_providers=voice_and_llm_providers,
        active_avatar_provider=active_avatar,
        active_llm_provider=active_llm,
        realtime_voice_ready=openai_ready or gemini_ready,
        photorealistic_avatar_ready=active_avatar is not None,
    )
