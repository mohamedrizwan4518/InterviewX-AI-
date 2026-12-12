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
