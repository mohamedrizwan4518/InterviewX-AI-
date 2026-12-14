from __future__ import annotations

import json
import re
from typing import Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.ai.interviewer_engine import generate_ai_turn
from app.core.deps import get_current_user
from app.models.entities import User

router = APIRouter(tags=["architecture"])


class ArchNode(BaseModel):
    id: str
    kind: str
    label: str
    specs: str = ""
    x: float = 0
    y: float = 0


class ArchEdge(BaseModel):
    id: str
    source: str
    target: str
    protocol: str = "HTTPS"


class ArchitectureReviewRequest(BaseModel):
    prompt_title: str = Field(min_length=2, max_length=200)
    nodes: list[ArchNode] = Field(default_factory=list, max_length=40)
    edges: list[ArchEdge] = Field(default_factory=list, max_length=80)
    notes: str = Field(default="", max_length=4000)


def analyze_topology_heuristics(nodes: list[ArchNode], edges: list[ArchEdge]) -> dict[str, Any]:
    """Run deterministic graph topology diagnostics on architecture nodes and edges."""
    kinds = {n.kind.lower() for n in nodes}
    connected_ids = {e.source for e in edges} | {e.target for e in edges}
    isolated = [n.label for n in nodes if n.id not in connected_ids]

    strengths: list[str] = []
    spofs: list[str] = []
    missing: list[str] = []

    if "load_balancer" in kinds or "cdn" in kinds:
        strengths.append("Includes ingress edge/load distribution layer to absorb traffic bursts.")
    else:
        missing.append("Load Balancer / Edge CDN for horizontal scaling and DDoS buffering")

    if "cache" in kinds:
        strengths.append("Separates hot-path read caching (Redis/Memcached) from primary storage.")
    else:
        missing.append("Distributed Cache (Redis) to offload hot read queries and session state")

    if "queue" in kinds:
        strengths.append("Decouples asynchronous background tasks via message queue / event bus.")
    else:
        missing.append("Async Message Queue (Kafka/SQS) for backpressure and webhook retries")

    if "gateway" in kinds:
        strengths.append("Centralizes auth, rate-limiting, and routing at an API Gateway.")

    if len(nodes) >= 3 and len(edges) < len(nodes) - 1:
        spofs.append("Graph has disconnected islands or insufficient upstream-to-downstream links.")
    if isolated:
        spofs.append(f"Disconnected component(s): {', '.join(isolated[:4])}")
    if "database" in kinds and sum(1 for n in nodes if n.kind.lower() == "database") == 1:
        spofs.append("Single primary database node without visible read-replica or failover tier.")
    if "service" in kinds and sum(1 for n in nodes if n.kind.lower() == "service") == 1 and "load_balancer" not in kinds:
        spofs.append("Single compute service instance lacks horizontal redundancy behind a Load Balancer.")

    score = 45
    score += min(len(nodes) * 5, 25)
    score += min(len(edges) * 4, 16)
    score += min(len(strengths) * 6, 18)
    score -= min(len(spofs) * 6, 18)
    score = max(15, min(96, score))

    return {
        "scalability_score": score,
        "strengths": strengths or ["Core system boundary is mapped and ready for scaling refinements."],
        "single_points_of_failure": spofs or ["No critical single points of failure flagged on topology."],
        "missing_components": missing,
        "follow_up_questions": [
            "How would you handle backpressure if downstream storage latency spikes 10x?",
            "What partitioning / sharding key prevents hot partitions at 50k RPS?",
            "Where do you enforce circuit breakers and idempotency keys on retries?",
        ],
        "staff_verdict": (
            f"Evaluated {len(nodes)} architecture components across {len(edges)} data flows. "
            + ("Strong multi-tier separation." if score >= 75 else "Add caching, queues, and redundant ingress to harden p99 reliability.")
        ),
    }


@router.post("/architecture/review")
async def review_architecture(
    payload: ArchitectureReviewRequest,
    _: User = Depends(get_current_user),
):
    """Evaluate a candidate's interactive system design graph with topology + AI Staff Architect review."""
    heuristic = analyze_topology_heuristics(payload.nodes, payload.edges)
    if not payload.nodes:
        return {
            **heuristic,
            "scalability_score": 0,
            "staff_verdict": "Add at least 2 architecture components and connect them before requesting a Staff Architect review.",
            "provider": "topology_analyzer",
        }

    node_desc = ", ".join(f"{n.label} ({n.kind}{': ' + n.specs if n.specs else ''})" for n in payload.nodes)
    id_to_label = {n.id: n.label for n in payload.nodes}
    edge_desc = ", ".join(
        f"{id_to_label.get(e.source, e.source)} --[{e.protocol}]--> {id_to_label.get(e.target, e.target)}"
        for e in payload.edges
    )

    sys_prompt = (
        "You are a Staff Systems Architect conducting a realistic system design review. "
        "Return ONLY valid JSON with keys: scalability_score (int 0-100), staff_verdict (string), "
        "strengths (array of strings), single_points_of_failure (array of strings), "
        "missing_components (array of strings), follow_up_questions (array of 3 concise deep-dive questions)."
    )
    user_msg = (
        f"Problem: {payload.prompt_title}\n"
        f"Components: {node_desc}\n"
        f"Data Flows: {edge_desc or 'None connected yet'}\n"
        f"Candidate Trade-off Notes: {payload.notes or 'None provided'}"
    )
    ai_res = await generate_ai_turn(sys_prompt, [], user_message=user_msg)
    reply = (ai_res.get("reply") or "").strip()

    if reply:
        match = re.search(r"\{[\s\S]*\}", reply)
        if match:
            try:
                parsed = json.loads(match.group(0))
                return {
                    "scalability_score": int(parsed.get("scalability_score", heuristic["scalability_score"])),
                    "staff_verdict": str(parsed.get("staff_verdict") or heuristic["staff_verdict"]),
                    "strengths": list(parsed.get("strengths") or heuristic["strengths"])[:5],
                    "single_points_of_failure": list(
                        parsed.get("single_points_of_failure") or heuristic["single_points_of_failure"]
                    )[:5],
                    "missing_components": list(
                        parsed.get("missing_components") or heuristic["missing_components"]
                    )[:5],
                    "follow_up_questions": list(
                        parsed.get("follow_up_questions") or heuristic["follow_up_questions"]
                    )[:4],
                    "provider": ai_res.get("provider", "gemini"),
                }
            except (json.JSONDecodeError, ValueError, TypeError):
                pass

    return {**heuristic, "provider": "topology_analyzer"}
