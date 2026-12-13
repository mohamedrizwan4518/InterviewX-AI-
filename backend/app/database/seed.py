from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.entities import CandidateProfile, Company, Interviewer, User, UserPreferences


def seed_initial_data(db: Session) -> None:
    """Seed corporate AI interviewer personas, company templates, and admin account idempotently."""
    settings = get_settings()

    admin_exists = db.query(User).filter(User.email == settings.ADMIN_EMAIL.lower()).first()
    if not admin_exists and settings.ADMIN_PASSWORD:
        admin_user = User(
            email=settings.ADMIN_EMAIL.lower(),
            full_name="InterviewX Administrator",
            hashed_password=hash_password(settings.ADMIN_PASSWORD),
            role="admin",
            subscription_tier="premium",
            is_active=True,
            is_verified=True,
        )
        db.add(admin_user)
        db.flush()
        db.add(CandidateProfile(user_id=admin_user.id, target_role="Platform Administrator"))
        db.add(UserPreferences(user_id=admin_user.id))

    interviewers = [
        {
            "slug": "marcus-vance-hr",
            "name": "Marcus Vance (AI)",
            "role_title": "Principal HR Manager",
            "gender_presentation": "male",
            "specialty": "Leadership, Behavioral & Executive Fit",
            "personality": "professional",
            "interview_style": "Structured STAR & Behavioral",
            "voice_name": "cedar",
            "accent": "North American",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": settings.TAVUS_MALE_HR_REPLICA_ID or "r7473bbefa5d",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated corporate HR interviewer focused on communication clarity, career trajectory, conflict resolution, and organizational alignment.",
        },
        {
            "slug": "david-chen-tech",
            "name": "David Chen (AI)",
            "role_title": "Senior Technical Engineer",
            "gender_presentation": "male",
            "specialty": "Algorithms, Backend Architecture & Live Coding",
            "personality": "strict",
            "interview_style": "Deep Technical & Complexity Analysis",
            "voice_name": "ash",
            "accent": "North American",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": settings.TAVUS_MALE_TECH_REPLICA_ID or "rbb3d627a705",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated senior systems engineer specializing in distributed backend scalability, DSA trade-offs, and production debugging.",
        },
        {
            "slug": "arjun-mehta-em",
            "name": "Arjun Mehta (AI)",
            "role_title": "Engineering Manager",
            "gender_presentation": "male",
            "specialty": "System Design, Execution & Cross-Team Delivery",
            "personality": "challenging",
            "interview_style": "Architecture & Scenario Pressure-Testing",
            "voice_name": "verse",
            "accent": "Indian English",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": settings.TAVUS_MALE_TECH_REPLICA_ID or "rff4f230c435",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated engineering manager evaluating end-to-end ownership, architectural trade-offs, and technical leadership under pressure.",
        },
        {
            "slug": "elena-rostova-hr",
            "name": "Elena Rostova (AI)",
            "role_title": "Senior HR Business Partner",
            "gender_presentation": "female",
            "specialty": "Talent Assessment, Culture & Negotiation",
            "personality": "friendly",
            "interview_style": "Empathetic Conversational & Behavioral",
            "voice_name": "marin",
            "accent": "North American",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": settings.TAVUS_FEMALE_HR_REPLICA_ID or "rc8992fe8e8e",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated HR partner guiding structured behavioral assessments, career motivation discussions, and compensation readiness.",
        },
        {
            "slug": "priya-nair-tech",
            "name": "Priya Nair (AI)",
            "role_title": "Staff Technical Engineer",
            "gender_presentation": "female",
            "specialty": "AI/ML Systems, Python & Cloud Engineering",
            "personality": "professional",
            "interview_style": "Applied Architecture & Cross-Questioning",
            "voice_name": "coral",
            "accent": "Neutral International",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": settings.TAVUS_FEMALE_TECH_REPLICA_ID or "ra60269d91d3",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated staff engineer probing machine learning pipelines, API design, database indexing, and production resilience.",
        },
        {
            "slug": "claire-bennett-hm",
            "name": "Claire Bennett (AI)",
            "role_title": "Director / Hiring Manager",
            "gender_presentation": "female",
            "specialty": "Final Hiring Bar, Ownership & Product Sense",
            "personality": "challenging",
            "interview_style": "Executive Decision-Making & Case Study",
            "voice_name": "sage",
            "accent": "British English",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": settings.TAVUS_FEMALE_HR_REPLICA_ID or "r042bf0ddb46",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated hiring manager conducting final-round role suitability, product judgment, and leadership evaluations.",
        },
    ]

    for item in interviewers:
        exists = db.query(Interviewer).filter(Interviewer.slug == item["slug"]).first()
        if not exists:
            db.add(Interviewer(**item, is_ai_generated=True))

    companies = [
        ("IBM", "Enterprise Cloud & AI", "Structured Technical + Behavioral", ["Cloud Architecture", "Enterprise Java/Python", "Problem Solving", "Client Communication"]),
        ("Google", "Search, Cloud & AI", "Algorithmic & System Design", ["DSA & Complexity", "Large-Scale Distributed Systems", "Googleyness & Ambiguity", "Clean Code"]),
        ("Amazon", "Cloud (AWS) & E-Commerce", "Leadership Principles + Coding", ["Leadership Principles (STAR)", "Scalable Services", "Operational Excellence", "DSA"]),
        ("Microsoft", "Cloud, Enterprise & AI", "Collaborative Engineering & Design", ["System Design", "Data Structures", "Growth Mindset", "Cloud & DevOps"]),
        ("Accenture", "Technology Consulting", "Project Walkthrough & Case Fit", ["Full-Stack Delivery", "Client Scenarios", "Agile Execution", "Cloud Fundamentals"]),
        ("Deloitte", "Advisory & Tech Consulting", "Case Study + Technical Depth", ["Business Impact", "Data & Analytics", "Structured Communication", "Architecture"]),
        ("Capgemini", "Digital Transformation", "Core Fundamentals & Project Defense", ["OOP & DBMS", "Web/API Engineering", "Scenario Problem Solving", "Teamwork"]),
        ("Infosys", "Global IT Services", "Fundamentals & Applied Coding", ["Core Programming", "SQL & DBMS", "Resume Projects", "Communication"]),
        ("TCS", "Enterprise IT & Consulting", "Technical + Managerial + HR", ["Programming Basics", "SDLC", "Project Architecture", "Adaptability"]),
        ("Wipro", "IT & Engineering Services", "Foundational Tech & HR Alignment", ["DSA Basics", "OOP", "Database Queries", "Behavioral Fit"]),
        ("Cognizant", "Digital Engineering", "Role-Specific Stack + Behavioral", ["Backend/Frontend Stack", "SQL", "Debugging", "Client Readiness"]),
        ("HCLTech", "Engineering & Infrastructure", "Systems & Applied Development", ["OS & Networking", "Programming", "Cloud Ops", "Troubleshooting"]),
        ("GlobalLogic", "Digital Product Engineering", "Product Craft & Deep Coding", ["Clean Architecture", "API Design", "DSA", "Testing"]),
        ("JPMorgan Chase", "Financial Technology", "High-Reliability Systems & Behavioral", ["Concurrency & Java/Python", "SQL & Transactions", "Security", "Risk Ownership"]),
    ]

    for name, industry, style, focus in companies:
        exists = db.query(Company).filter(Company.name == name).first()
        if not exists:
            db.add(
                Company(
                    name=name,
                    industry=industry,
                    interview_style=style,
                    focus_areas=focus,
                    description=f"Publicly inspired preparation template for {name} interviews focusing on {', '.join(focus)}. Not affiliated with or endorsed by {name}.",
                )
            )

    db.commit()
