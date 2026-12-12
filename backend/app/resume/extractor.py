from __future__ import annotations

import re
from pathlib import Path
from typing import Any

import docx
import pymupdf

KNOWN_SKILLS = [
    "Python", "Java", "C++", "C", "JavaScript", "TypeScript", "React", "Next.js",
    "FastAPI", "Django", "Flask", "Node.js", "SQL", "PostgreSQL", "MySQL", "MongoDB",
    "Redis", "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Machine Learning",
    "Deep Learning", "NLP", "Generative AI", "Computer Vision", "PyTorch", "TensorFlow",
    "Power BI", "Microsoft Fabric", "Tableau", "Data Engineering", "Spark", "Kafka",
    "Git", "Linux", "System Design", "DSA", "OOP", "REST API", "GraphQL", "WebRTC",
]


def extract_text_from_file(file_path: Path, file_type: str) -> str:
    """Extract plain text from a PDF or DOCX resume file."""
    ext = file_type.lower().lstrip(".")
    if ext == "pdf":
        parts: list[str] = []
        with pymupdf.open(str(file_path)) as doc:
            for page in doc:
                parts.append(page.get_text("text"))
        return "\n".join(parts).strip()
    if ext == "docx":
        document = docx.Document(str(file_path))
        paragraphs = [p.text.strip() for p in document.paragraphs if p.text.strip()]
        for table in document.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    paragraphs.append(row_text)
        return "\n".join(paragraphs).strip()
    raise ValueError(f"Unsupported file type: {file_type}")


def analyze_resume_text(raw_text: str, fallback_name: str = "") -> tuple[dict[str, Any], int]:
    """Parse extracted resume text into structured sections and compute completeness."""
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
    candidate_name = lines[0][:80] if lines else fallback_name

    text_lower = raw_text.lower()
    detected_skills: list[str] = []
    for skill in KNOWN_SKILLS:
        pattern = r"(?<!\w)" + re.escape(skill.lower()) + r"(?!\w)"
        if re.search(pattern, text_lower):
            detected_skills.append(skill)

    sections = {
        "education": _extract_section(lines, ["education", "academic", "university", "degree"]),
        "projects": _extract_section(lines, ["projects", "project", "key projects"]),
        "experience": _extract_section(lines, ["experience", "work experience", "internship", "employment"]),
        "certifications": _extract_section(lines, ["certifications", "certificates", "licenses"]),
        "achievements": _extract_section(lines, ["achievements", "awards", "honors"]),
    }

    emails = re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", raw_text)
    completeness = 20
    if candidate_name:
        completeness += 10
    if emails:
        completeness += 10
    if len(detected_skills) >= 3:
        completeness += 20
    elif detected_skills:
        completeness += 10
    if sections["education"]:
        completeness += 10
    if sections["experience"]:
        completeness += 15
    if sections["projects"]:
        completeness += 15

    parsed = {
        "candidate_name": candidate_name,
        "email": emails[0] if emails else None,
        "skills": detected_skills,
        "education": sections["education"],
        "projects": sections["projects"],
        "experience": sections["experience"],
        "certifications": sections["certifications"],
        "achievements": sections["achievements"],
        "word_count": len(raw_text.split()),
    }
    return parsed, min(completeness, 100)


def _extract_section(lines: list[str], headings: list[str]) -> list[str]:
    captured: list[str] = []
    capture = False
    stop_words = {
        "education", "skills", "technical skills", "projects", "experience",
        "work experience", "internship", "certifications", "achievements", "summary",
    }
    for line in lines:
        normalized = line.lower().strip(":- ")
        if any(normalized == h or normalized.startswith(h + ":") for h in headings):
            capture = True
            continue
        if capture:
            if normalized in stop_words and len(captured) > 0:
                break
            captured.append(line)
            if len(captured) >= 8:
                break
    return captured


def compare_resume_with_jd(resume_skills: list[str], jd_text: str) -> dict[str, Any]:
    """Extract required skills from JD text and compute match score & missing skills."""
    jd_lower = jd_text.lower()
    jd_skills: list[str] = []
    for skill in KNOWN_SKILLS:
        pattern = r"(?<!\w)" + re.escape(skill.lower()) + r"(?!\w)"
        if re.search(pattern, jd_lower):
            jd_skills.append(skill)

    resume_set = {s.lower() for s in resume_skills}
    matched = [s for s in jd_skills if s.lower() in resume_set]
    missing = [s for s in jd_skills if s.lower() not in resume_set]

    match_score = round((len(matched) / len(jd_skills)) * 100) if jd_skills else 65
    return {
        "required_skills": jd_skills,
        "matched_skills": matched,
        "missing_skills": missing,
        "match_score": match_score,
    }
