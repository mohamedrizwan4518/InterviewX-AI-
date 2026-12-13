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
        {
            "slug": "ryan-park-cloud",
            "name": "Ryan Park (AI)",
            "role_title": "Cloud & Security Architect",
            "gender_presentation": "male",
            "specialty": "AWS/GCP, Kubernetes, Zero-Trust & SRE Resilience",
            "personality": "strict",
            "interview_style": "Production Incident & Cloud Trade-Offs",
            "voice_name": "ash",
            "accent": "North American",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": "r8495a788aa1",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated cloud security architect probing multi-region failover, container isolation, IAM boundaries, and SRE observability.",
        },
        {
            "slug": "kenji-sato-ai",
            "name": "Kenji Sato (AI)",
            "role_title": "AI & Data Science Lead",
            "gender_presentation": "male",
            "specialty": "Generative AI, RAG Pipelines, Evaluation & MLOps",
            "personality": "challenging",
            "interview_style": "Applied ML Research & System Rigor",
            "voice_name": "verse",
            "accent": "North American",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": "r79996137c01",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated ML lead evaluating retrieval quality, embeddings vs. BM25 trade-offs, hallucination guardrails, and inference latency.",
        },
        {
            "slug": "nadia-kapoor-vp",
            "name": "Nadia Kapoor (AI)",
            "role_title": "VP of Engineering & Systems",
            "gender_presentation": "female",
            "specialty": "High-Scale Distributed Architecture & Exec Strategy",
            "personality": "professional",
            "interview_style": "Boardroom Architecture & Scalability",
            "voice_name": "sage",
            "accent": "British English",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": "r8fbdfb197a8",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated engineering VP conducting senior architecture reviews, SLA capacity planning, and cross-org technical leadership rounds.",
        },
        {
            "slug": "sophia-lin-pm",
            "name": "Sophia Lin (AI)",
            "role_title": "Product & Case Study Director",
            "gender_presentation": "female",
            "specialty": "Product Strategy, KPIs, Case Studies & GTM",
            "personality": "friendly",
            "interview_style": "Structured Product Sense & Case Study",
            "voice_name": "marin",
            "accent": "North American",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": "r12de861fc9f",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated product director testing metric decomposition, prioritization frameworks, user empathy, and executive storytelling.",
        },
        {
            "slug": "maya-wu-campus",
            "name": "Maya Wu (AI)",
            "role_title": "Campus & Early-Career Recruiter",
            "gender_presentation": "female",
            "specialty": "Internships, CS Fundamentals & Career Launch",
            "personality": "friendly",
            "interview_style": "Supportive Coaching & Core Foundations",
            "voice_name": "coral",
            "accent": "Neutral International",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": "r1ce7f5b22d4",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated university recruiter helping graduates master project walkthroughs, OOP/DBMS basics, and confident self-introductions.",
        },
        {
            "slug": "amara-brooks-fe",
            "name": "Amara Brooks (AI)",
            "role_title": "Principal Frontend & UI Architect",
            "gender_presentation": "female",
            "specialty": "React, TypeScript, WebRTC & Design Systems",
            "personality": "professional",
            "interview_style": "Interactive UI Craft & Browser Internals",
            "voice_name": "coral",
            "accent": "North American",
            "avatar_provider": settings.PREFERRED_AVATAR_PROVIDER,
            "provider_avatar_id": "r1be256ed5f2",
            "provider_persona_id": settings.TAVUS_DEFAULT_PERSONA_ID or None,
            "bio": "AI-generated frontend architect probing state machines, rendering bottlenecks, accessibility contrast, and real-time media APIs.",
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
