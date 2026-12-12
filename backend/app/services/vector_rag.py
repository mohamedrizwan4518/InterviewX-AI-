from __future__ import annotations

import logging
import math
import re
from collections import Counter
from typing import Any

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

COLLECTION_NAME = "interviewx_docs"


def _chunk_text(text: str, chunk_size: int = 400) -> list[str]:
    words = text.split()
    return [" ".join(words[i : i + chunk_size]) for i in range(0, len(words), chunk_size) if words[i : i + chunk_size]]


def _local_cosine_similarity(query: str, chunks: list[str]) -> list[tuple[float, str]]:
    q_tokens = Counter(re.findall(r"\w+", query.lower()))
    if not q_tokens:
        return [(0.0, c) for c in chunks[:3]]
    scored: list[tuple[float, str]] = []
    for chunk in chunks:
        c_tokens = Counter(re.findall(r"\w+", chunk.lower()))
        dot = sum(q_tokens[w] * c_tokens[w] for w in q_tokens)
        norm = math.sqrt(sum(v * v for v in q_tokens.values())) * math.sqrt(
            sum(v * v for v in c_tokens.values()) or 1
        )
        scored.append((dot / norm if norm else 0.0, chunk))
    scored.sort(key=lambda x: x[0], reverse=True)
    return scored


async def index_document_for_rag(
    user_id: str,
    doc_id: str,
    doc_type: str,
    raw_text: str,
) -> dict[str, Any]:
    """
    Index resume or JD text into Qdrant when reachable; gracefully falls back to
    in-DB text retrieval if Qdrant is not running locally.
    """
    settings = get_settings()
    chunks = _chunk_text(raw_text, chunk_size=140)
    if not chunks:
        return {"indexed": 0, "backend": "none"}

    # Try Qdrant health first with short timeout so local non-Docker runs never stall
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            health = await client.get(f"{settings.QDRANT_URL}/collections")
            if health.status_code >= 400:
                return {"indexed": len(chunks), "backend": "local_fallback"}

            # Ensure collection exists (128-dim lightweight deterministic vector or provider vector)
            await client.put(
                f"{settings.QDRANT_URL}/collections/{COLLECTION_NAME}",
                json={"vectors": {"size": 64, "distance": "Cosine"}},
            )
            points = [
                {
                    "id": abs(hash(f"{doc_id}-{idx}")) % (2**31),
                    "vector": _hash_embedding(chunk, dims=64),
                    "payload": {
                        "user_id": user_id,
                        "doc_id": doc_id,
                        "doc_type": doc_type,
                        "text": chunk,
                    },
                }
                for idx, chunk in enumerate(chunks[:20])
            ]
            await client.put(
                f"{settings.QDRANT_URL}/collections/{COLLECTION_NAME}/points",
                json={"points": points},
            )
            return {"indexed": len(points), "backend": "qdrant"}
    except httpx.HTTPError:
        return {"indexed": len(chunks), "backend": "local_fallback"}


async def retrieve_relevant_context(
    user_id: str,
    query: str,
    fallback_text: str = "",
    limit: int = 3,
) -> list[str]:
    """Retrieve top relevant resume/JD snippets from Qdrant or local cosine fallback."""
    settings = get_settings()
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            resp = await client.post(
                f"{settings.QDRANT_URL}/collections/{COLLECTION_NAME}/points/search",
                json={
                    "vector": _hash_embedding(query, dims=64),
                    "limit": limit,
                    "with_payload": True,
                    "filter": {"must": [{"key": "user_id", "match": {"value": user_id}}]},
                },
            )
            if resp.status_code == 200:
                hits = resp.json().get("result", [])
                texts = [h.get("payload", {}).get("text", "") for h in hits if h.get("payload")]
                if texts:
                    return texts
    except httpx.HTTPError:
        pass

    if not fallback_text:
        return []
    chunks = _chunk_text(fallback_text, chunk_size=140)
    return [c for _, c in _local_cosine_similarity(query, chunks)[:limit]]


def _hash_embedding(text: str, dims: int = 64) -> list[float]:
    vec = [0.0] * dims
    for token in re.findall(r"\w+", text.lower()):
        idx = abs(hash(token)) % dims
        vec[idx] += 1.0
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / norm for v in vec]
