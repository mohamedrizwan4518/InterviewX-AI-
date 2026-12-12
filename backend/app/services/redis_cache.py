from __future__ import annotations

import json
import logging
from typing import Any

import redis

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class CacheService:
    """Redis-backed cache with automatic in-memory fallback for local non-Docker execution."""

    def __init__(self) -> None:
        self._memory: dict[str, str] = {}
        self._client: redis.Redis | None = None
        self._checked = False

    def _get_redis(self) -> redis.Redis | None:
        if self._checked:
            return self._client
        self._checked = True
        settings = get_settings()
        try:
            client = redis.Redis.from_url(
                settings.REDIS_URL,
                socket_connect_timeout=0.5,
                socket_timeout=0.5,
                decode_responses=True,
            )
            client.ping()
            self._client = client
        except Exception:
            self._client = None
        return self._client

    def set_json(self, key: str, value: Any, ttl_seconds: int = 1800) -> None:
        payload = json.dumps(value)
        client = self._get_redis()
        if client:
            try:
                client.setex(key, ttl_seconds, payload)
                return
            except Exception:
                pass
        self._memory[key] = payload

    def get_json(self, key: str) -> Any | None:
        client = self._get_redis()
        if client:
            try:
                raw = client.get(key)
                return json.loads(raw) if raw else None
            except Exception:
                pass
        raw = self._memory.get(key)
        return json.loads(raw) if raw else None

    def backend_name(self) -> str:
        return "redis" if self._get_redis() else "in_memory_fallback"


cache_service = CacheService()
