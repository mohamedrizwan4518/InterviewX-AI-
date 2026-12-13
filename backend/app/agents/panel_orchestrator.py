from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class PanelAgent:
    key: str
    display_name: str
    role_title: str
    focus: str


PANEL_AGENTS: list[PanelAgent] = [
    PanelAgent(
        key="hr_manager",
        display_name="Marcus Vance (AI)",
        role_title="HR Manager",
        focus="Introduction, communication clarity, behavioral STAR examples, career goals, and relocation/salary readiness.",
    ),
    PanelAgent(
        key="technical_lead",
        display_name="Priya Nair (AI)",
        role_title="Technical Lead",
        focus="Core programming fundamentals, database concepts, problem-solving, and resume technical stack verification.",
    ),
    PanelAgent(
        key="senior_engineer",
        display_name="David Chen (AI)",
        role_title="Senior Engineer",
        focus="Project architecture, debugging, edge-case scalability, system design, and technical trade-offs.",
    ),
    PanelAgent(
        key="hiring_manager",
        display_name="Claire Bennett (AI)",
        role_title="Hiring Manager",
        focus="Ownership, teamwork, conflict scenarios, decision-making under pressure, and overall role suitability.",
    ),
]


def select_panel_agent(turn_index: int) -> PanelAgent:
    """Rotate smoothly across the 4 corporate panel specialists."""
    return PANEL_AGENTS[turn_index % len(PANEL_AGENTS)]


def build_panel_agent_instruction(base_prompt: str, agent: PanelAgent, asked_questions: list[str]) -> str:
    asked_block = "\n".join(f"- {q[:140]}" for q in asked_questions[-8:]) or "None yet."
    return (
        f"{base_prompt}\n\n"
        f"PANEL MODE ACTIVE — CURRENT SPEAKING AGENT:\n"
        f"- Speaking Panelist: {agent.display_name} ({agent.role_title})\n"
        f"- Your Panelist Focus: {agent.focus}\n"
        f"- Coordinate with the rest of the panel through shared memory. Do NOT repeat any of these previously asked questions:\n"
        f"{asked_block}\n"
        f"Address the candidate naturally from the perspective of {agent.role_title}."
    )


GD_PEERS: list[PanelAgent] = [
    PanelAgent(
        key="gd_analyst",
        display_name="Aarav Verma (AI Peer)",
        role_title="Data & Feasibility Peer",
        focus="Data-backed metrics, budget constraints, and quantifiable ROI trade-offs.",
    ),
    PanelAgent(
        key="gd_strategist",
        display_name="Maya Lin (AI Peer)",
        role_title="Product & Strategy Peer",
        focus="Customer adoption, market differentiation, user ethics, and stakeholder alignment.",
    ),
    PanelAgent(
        key="gd_architect",
        display_name="Zaid Khan (AI Peer)",
        role_title="Architecture & Risk Peer",
        focus="Operational resilience, edge-case failure modes, and execution feasibility.",
    ),
]


def select_gd_peer(turn_index: int) -> PanelAgent:
    """Rotate across the 3 peer participants in a Group Discussion round."""
    return GD_PEERS[turn_index % len(GD_PEERS)]


def build_gd_peer_instruction(base_prompt: str, peer: PanelAgent, recent_turns: list[str]) -> str:
    context = "\n".join(f"- {t[:160]}" for t in recent_turns[-6:]) or "Opening round of discussion."
    return (
        f"{base_prompt}\n\n"
        f"GROUP DISCUSSION (GD) MULTI-PEER SIMULATION ACTIVE:\n"
        f"- You are now speaking as peer participant: {peer.display_name} ({peer.role_title}).\n"
        f"- Your Discussion Perspective: {peer.focus}\n"
        f"- Rules: React briefly (2-3 sentences) to what the candidate or previous peer said, add one sharp new angle or constructive counterpoint, and invite the candidate's viewpoint naturally.\n"
        f"- Recent Discussion Points:\n{context}"
    )
