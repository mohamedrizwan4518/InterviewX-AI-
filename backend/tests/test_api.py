from __future__ import annotations

import os
from pathlib import Path
from unittest.mock import AsyncMock, patch

import docx
import pytest
from fastapi.testclient import TestClient

# Use isolated test DB before importing app
TEST_DB_PATH = Path("./test_interviewx.db")
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH}"
os.environ["ENVIRONMENT"] = "development"
os.environ["UPLOAD_DIR"] = "./test_uploads"
os.environ["MAINTENANCE_MODE"] = "false"

from app.main import app  # noqa: E402
from app.database.session import Base, engine  # noqa: E402
from app.database.seed import seed_initial_data  # noqa: E402
from app.database.session import SessionLocal  # noqa: E402


@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()

    with TestClient(app) as c:
        yield c

    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


def test_health_and_providers(client: TestClient):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

    prov = client.get("/api/v1/system/providers")
    assert prov.status_code == 200
    body = prov.json()
    assert len(body["avatar_providers"]) == 3
    assert len(body["voice_and_llm_providers"]) == 2


def test_auth_lifecycle_and_dashboard(client: TestClient):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "candidate@interviewx.ai",
            "full_name": "Aarav Sharma",
            "password": "StrongPassword123!",
            "target_role": "Backend AI Engineer",
        },
    )
    assert reg.status_code == 201
    tokens = reg.json()
    assert "access_token" in tokens
    assert "refresh_token" in tokens
    verify_code = tokens["verification_token_preview"]
    assert verify_code

    # Verify email
    v_resp = client.post("/api/v1/auth/verify-email", json={"token": verify_code})
    assert v_resp.status_code == 200

    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["is_verified"] is True
    assert me.json()["profile"]["target_role"] == "Backend AI Engineer"

    # Dashboard summary
    dash = client.get("/api/v1/dashboard/summary", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["welcome_name"] == "Aarav Sharma"

    # Refresh token rotation
    ref = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert ref.status_code == 200
    assert ref.json()["access_token"] != tokens["access_token"]


def test_resume_upload_jd_and_interview_ws(client: TestClient, tmp_path: Path):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "candidate@interviewx.ai", "password": "StrongPassword123!"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create a real DOCX resume
    doc_path = tmp_path / "resume.docx"
    doc = docx.Document()
    doc.add_paragraph("Aarav Sharma")
    doc.add_paragraph("aarav@example.com")
    doc.add_paragraph("Skills: Python, FastAPI, SQL, Machine Learning, Docker, React")
    doc.add_paragraph("Projects:")
    doc.add_paragraph("Built an AI-powered semantic firewall using FastAPI and sentence transformers.")
    doc.add_paragraph("Experience:")
    doc.add_paragraph("Backend Intern at CloudScale Inc.")
    doc.save(str(doc_path))

    with open(doc_path, "rb") as f:
        up = client.post(
            "/api/v1/resumes/upload",
            headers=headers,
            files={"file": ("resume.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
        )
    assert up.status_code == 201
    resume_data = up.json()
    assert "Python" in resume_data["parsed_data"]["skills"]
    assert resume_data["completeness_score"] >= 60

    # Analyze JD
    jd = client.post(
        "/api/v1/job-descriptions",
        headers=headers,
        json={
            "title": "Senior Python AI Engineer",
            "company_name": "Microsoft",
            "raw_text": "Looking for Python, FastAPI, PostgreSQL, Docker, Kubernetes, and Machine Learning experience.",
        },
    )
    assert jd.status_code == 201
    assert "PostgreSQL" in jd.json()["missing_skills"]

    # List interviewers & companies
    interviewers = client.get("/api/v1/interviewers")
    assert interviewers.status_code == 200
    assert len(interviewers.json()) == 12
    assert all(i["is_ai_generated"] is True for i in interviewers.json())

    companies = client.get("/api/v1/companies")
    assert companies.status_code == 200
    assert len(companies.json()) >= 14

    # Create interview session
    sess = client.post(
        "/api/v1/interviews",
        headers=headers,
        json={
            "title": "Microsoft Technical Mock",
            "interview_mode": "technical",
            "difficulty": "intermediate",
            "language": "English",
            "duration_minutes": 30,
            "company_name": "Microsoft",
            "target_role": "Senior Python AI Engineer",
            "interviewer_slug": "priya-nair-tech",
            "resume_id": resume_data["id"],
            "job_description_id": jd.json()["id"],
            "recording_consent": False,
        },
    )
    assert sess.status_code == 201
    session_id = sess.json()["id"]

    # Check honest unconfigured avatar response when no API key is set
    with patch("app.services.avatar_provider.get_settings") as mock_settings:
        s_obj = mock_settings.return_value
        s_obj.PREFERRED_AVATAR_PROVIDER = "tavus"
        s_obj.TAVUS_API_KEY = ""
        s_obj.LIVEAVATAR_API_KEY = ""
        s_obj.SIMLI_API_KEY = ""
        av = client.post(f"/api/v1/interviews/{session_id}/avatar-session", headers=headers)
        assert av.status_code == 200
        assert av.json()["configured"] is False

    # Test real-time WebSocket flow with mocked LLM turn
    mock_reply = {
        "configured": True,
        "provider": "openai",
        "reply": "Hello Aarav, I am Priya Nair, your AI-generated Staff Technical Engineer interviewer. Let's discuss your semantic firewall project—why did you choose FastAPI?",
        "error": None,
    }
    with patch("app.websocket.interview_ws.generate_ai_turn", new=AsyncMock(return_value=mock_reply)):
        with client.websocket_connect(f"/ws/interview/{session_id}?token={token}") as ws:
            conn = ws.receive_json()
            assert conn["type"] == "connected"

            ws.send_json({"type": "start_interview"})
            assert ws.receive_json()["state"] == "thinking"
            assert ws.receive_json()["state"] == "speaking"
            ai_msg = ws.receive_json()
            assert ai_msg["type"] == "ai_response"
            assert "AI-generated" in ai_msg["text"]

            # Test barge-in interruption
            ws.send_json({"type": "interrupt"})
            assert ws.receive_json()["state"] == "interrupted"
            ack = ws.receive_json()
            assert ack["type"] == "interrupted_ack"
            assert ack["state"] == "listening"

    # Analytics & PDF report check
    ov = client.get("/api/v1/analytics/overview", headers=headers)
    assert ov.status_code == 200
    assert ov.json()["total_sessions"] >= 1

    pdf_resp = client.get(f"/api/v1/analytics/sessions/{session_id}/report.pdf", headers=headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF-")

    # Coding problems & Admin RBAC check
    probs = client.get("/api/v1/coding/problems")
    assert probs.status_code == 200
    assert len(probs.json()) >= 2

    admin_denied = client.get("/api/v1/admin/metrics", headers=headers)
    assert admin_denied.status_code == 403

    # Multi-round progression & Replay consent enforcement
    nr = client.post(f"/api/v1/interviews/{session_id}/next-round", headers=headers)
    assert nr.status_code == 200
    assert nr.json()["round_number"] == 2

    # Session was created with recording_consent=False -> upload must be rejected (403)
    rec_denied = client.post(
        f"/api/v1/interviews/{session_id}/recording",
        headers=headers,
        files={"file": ("clip.webm", b"webm-bytes", "video/webm")},
    )
    assert rec_denied.status_code == 403

    rep = client.get(f"/api/v1/interviews/{session_id}/replay", headers=headers)
    assert rep.status_code == 200
    assert rep.json()["has_recording"] is False


def test_inr_razorpay_hmac_and_direct_upi(client: TestClient):
    import hashlib
    import hmac
    from unittest.mock import MagicMock

    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "payer@interviewx.ai",
            "full_name": "Rohan Verma",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    plans = client.get("/api/v1/billing/plans")
    assert plans.status_code == 200
    assert plans.json()["currency"] == "INR"

    with patch("app.api.billing.get_settings") as mock_settings:
        s = mock_settings.return_value
        s.RAZORPAY_KEY_ID = "rzp_test_123"
        s.RAZORPAY_KEY_SECRET = "secret_xyz_test"
        s.RAZORPAY_WEBHOOK_SECRET = "whsec_test"
        s.MERCHANT_UPI_ID = "founder@okicici"
        s.MERCHANT_NAME = "InterviewX AI"

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {"id": "order_test_999", "amount": 99900, "currency": "INR"}

        with patch("app.api.billing.httpx.AsyncClient.post", new=AsyncMock(return_value=mock_resp)):
            order = client.post(
                "/api/v1/billing/create-order",
                headers=headers,
                json={"plan_tier": "pro", "billing_cycle": "monthly"},
            )
        assert order.status_code == 200
        assert order.json()["amount_paise"] == 99900

        # Tampered signature must fail
        bad = client.post(
            "/api/v1/billing/verify-payment",
            headers=headers,
            json={
                "razorpay_order_id": "order_test_999",
                "razorpay_payment_id": "pay_test_777",
                "razorpay_signature": "tampered_sig",
            },
        )
        assert bad.status_code == 400

        # Valid HMAC-SHA256 signature upgrades tier to pro
        valid_sig = hmac.new(
            b"secret_xyz_test",
            b"order_test_999|pay_test_777",
            hashlib.sha256,
        ).hexdigest()
        good = client.post(
            "/api/v1/billing/verify-payment",
            headers=headers,
            json={
                "razorpay_order_id": "order_test_999",
                "razorpay_payment_id": "pay_test_777",
                "razorpay_signature": valid_sig,
            },
        )
        assert good.status_code == 200
        assert good.json()["plan_tier"] == "pro"

        # Direct UPI intent & UTR submission
        upi = client.post(
            "/api/v1/billing/direct-upi",
            headers=headers,
            json={"plan_tier": "premium", "billing_cycle": "monthly"},
        )
        assert upi.status_code == 200
        assert "upi://pay?" in upi.json()["upi_uri"]

        utr = client.post(
            "/api/v1/billing/submit-upi-utr",
            headers=headers,
            json={"transaction_id": upi.json()["transaction_id"], "utr_reference": "432198765432"},
        )
        assert utr.status_code == 200
        assert utr.json()["status"] == "pending_verification"


@pytest.mark.asyncio
async def test_rag_cache_retention_and_admin_seed(client: TestClient):
    from app.core.config import get_settings
    from app.services.redis_cache import cache_service
    from app.services.vector_rag import retrieve_relevant_context

    # Verify cache service works (Redis or in-memory fallback)
    cache_service.set_json("smoke:key", {"ok": True}, ttl_seconds=60)
    assert cache_service.get_json("smoke:key") == {"ok": True}

    # Verify RAG local fallback retrieves matching resume chunk
    hits = await retrieve_relevant_context(
        user_id="u1",
        query="semantic firewall TF-IDF",
        fallback_text="Built an AI semantic firewall using TF-IDF similarity and FastAPI.",
        limit=1,
    )
    assert len(hits) == 1
    assert "TF-IDF" in hits[0]

    # Verify seeded admin account can sign in & purge recordings
    settings = get_settings()
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": settings.ADMIN_EMAIL, "password": settings.ADMIN_PASSWORD},
    )
    assert admin_login.status_code == 200
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    metrics = client.get("/api/v1/admin/metrics", headers=admin_headers)
    assert metrics.status_code == 200
    assert "cache_backend" in metrics.json()

    purge = client.post("/api/v1/admin/purge-expired-recordings", headers=admin_headers)
    assert purge.status_code == 200
    assert purge.json()["purged_count"] >= 0


def test_isolated_code_sandbox_and_panel_orchestrator():
    import sys
    sandbox_dir = str(Path(__file__).resolve().parents[2] / "infrastructure" / "sandbox")
    if sandbox_dir not in sys.path:
        sys.path.insert(0, sandbox_dir)

    from runner import app as sandbox_app
    from app.agents.panel_orchestrator import select_panel_agent

    assert select_panel_agent(0).role_title == "HR Manager"
    assert select_panel_agent(1).role_title == "Technical Lead"

    with TestClient(sandbox_app) as sc:
        h = sc.get("/health")
        assert h.status_code == 200
        assert h.json()["runtimes"]["sql"] is True

        sql_res = sc.post(
            "/execute",
            json={
                "language": "sql",
                "code": "SELECT name FROM employees WHERE salary > 130000;",
            },
        )
        assert sql_res.status_code == 200
        assert "Alice" in sql_res.json()["stdout"]

        py_res = sc.post(
            "/execute",
            json={
                "language": "python",
                "code": "a, b = map(int, input().split()); print(a + b)",
                "stdin": "3 4\n",
                "test_cases": [{"input": "10 20\n", "expected_output": "30"}],
            },
        )
        assert py_res.status_code == 200
        assert py_res.json()["passed_count"] == 1


def test_expanded_interviewer_roster_arena_and_hints(client: TestClient):
    hosts = client.get("/api/v1/interviewers")
    assert hosts.status_code == 200
    slugs = {h["slug"] for h in hosts.json()}
    assert len(slugs) >= 12
    assert {"ryan-park-cloud", "kenji-sato-ai", "nadia-kapoor-vp", "sophia-lin-pm", "maya-wu-campus", "amara-brooks-fe"}.issubset(slugs)

    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "arena_user@interviewx.ai",
            "full_name": "Neha Kulkarni",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    sess = client.post(
        "/api/v1/interviews",
        headers=headers,
        json={"title": "Cloud Architecture Mock", "interview_mode": "system_design", "interviewer_slug": "ryan-park-cloud"},
    )
    assert sess.status_code == 201
    sid = sess.json()["id"]

    with patch(
        "app.ai.interviewer_engine.generate_structured_json",
        new=AsyncMock(
            return_value=(
                {"framework": "Trade-Off Matrix", "key_angles": ["Multi-AZ failover", "RTO/RPO", "IAM scope"], "caution": "Avoid hand-waving DNS TTLs."},
                None,
            )
        ),
    ):
        hint = client.post(f"/api/v1/interviews/{sid}/coach-hint", headers=headers, json={"draft_text": "Active-passive RDS"})
        assert hint.status_code == 200
        assert hint.json()["configured"] is True
        assert hint.json()["framework"] == "Trade-Off Matrix"

    with patch(
        "app.api.coach.generate_structured_json",
        new=AsyncMock(
            side_effect=[
                ({"question": "Explain circuit breakers vs retries.", "target_signals": ["Jitter", "Cascade prevention", "Half-open state"], "time_limit_seconds": 60}, None),
                ({"score": 88, "strengths": ["Clear cascading prevention"], "missing_signals": ["Exponential backoff with jitter"], "executive_rewrite": "I combine bounded retries with jitter and fail-fast circuit breakers.", "delivery_tip": "Lead with the failure mode first."}, None),
                ({"hook_line": "Cut p99 latency by 48%.", "polished_pitch": "When our payment cache saturated, I partitioned hot keys and reduced p99 latency by 48%."}, None),
            ]
        ),
    ):
        dq = client.post("/api/v1/coach/drill/question", headers=headers, json={"topic": "System Design", "difficulty": "intermediate"})
        assert dq.status_code == 200
        assert dq.json()["time_limit_seconds"] == 60

        de = client.post(
            "/api/v1/coach/drill/evaluate",
            headers=headers,
            json={"topic": "System Design", "question": dq.json()["question"], "answer": "Circuit breakers stop retry storms.", "elapsed_seconds": 30},
        )
        assert de.status_code == 200
        assert de.json()["score"] == 88

        story = client.post(
            "/api/v1/coach/star-stories",
            headers=headers,
            json={
                "title": "Redis Hot-Key Fix",
                "competency": "Ownership & Impact",
                "situation": "Black Friday cache saturation",
                "task": "Stabilize p99 under 50ms",
                "action": "Added client-side L1 cache + consistent hashing",
                "result": "Reduced p99 by 48%",
                "polish_with_ai": True,
            },
        )
        assert story.status_code == 200
        stories = story.json()["stories"]
        assert len(stories) == 1
        story_id = stories[0]["id"]
        assert stories[0]["hook_line"] == "Cut p99 latency by 48%."

        listed = client.get("/api/v1/coach/star-stories", headers=headers)
        assert listed.status_code == 200
        assert len(listed.json()["stories"]) == 1

        deleted = client.delete(f"/api/v1/coach/star-stories/{story_id}", headers=headers)
        assert deleted.status_code == 200
        assert deleted.json()["stories"] == []


def test_full_signup_dossier_photo_preview_and_ai_prompt(client: TestClient, tmp_path: Path):
    # 1. Pre-signup resume preview parsing
    doc_path = tmp_path / "signup_resume.docx"
    doc = docx.Document()
    doc.add_paragraph("Rizwan Mohamed")
    doc.add_paragraph("Skills: Python, FastAPI, Power BI, Microsoft Fabric, PostgreSQL")
    doc.add_paragraph("Education:\nB.Tech Computer Science, Achariya College")
    doc.add_paragraph("Projects:\nAegis AI Semantic Firewall using FastAPI")
    doc.save(str(doc_path))

    with open(doc_path, "rb") as f:
        prev = client.post(
            "/api/v1/auth/preview-resume",
            files={"file": ("signup_resume.docx", f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
        )
    assert prev.status_code == 200
    assert "Python" in prev.json()["parsed_data"]["skills"]

    # 2. Full onboarding registration with education, experience, projects, certifications & extras
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "full_dossier@interviewx.ai",
            "full_name": "Rizwan Mohamed",
            "password": "StrongPassword123!",
            "target_role": "AI Systems Engineer",
            "target_company": "Microsoft",
            "headline": "AI Security & Full-Stack Builder",
            "experience_years": 1.5,
            "preferred_language": "English",
            "dossier": {
                "location": "Puducherry, India",
                "github_url": "https://github.com/mohamedrizwan4518",
                "career_goal": "Architect low-latency enterprise AI systems.",
                "skills": ["Python", "FastAPI", "React", "Power BI"],
                "education": [
                    {
                        "degree": "B.Tech",
                        "institution": "Achariya College of Engineering",
                        "field_of_study": "Computer Science",
                        "year": "2026",
                        "grade": "8.9 CGPA",
                    }
                ],
                "experience": [
                    {
                        "role": "AI Engineering Intern",
                        "company": "Nexus Cloud Labs",
                        "kind": "Internship",
                        "duration": "6 months",
                        "highlights": "Built semantic attack detection microservice.",
                    }
                ],
                "projects": [
                    {
                        "name": "Aegis AI Firewall",
                        "tech_stack": "Python, TF-IDF, Streamlit",
                        "description": "Real-time prompt injection detection engine.",
                        "link": "",
                    }
                ],
                "certifications": [
                    {
                        "name": "Microsoft Certified: Fabric Analytics Engineer",
                        "issuer": "Microsoft",
                        "year": "2025",
                        "credential_id": "MS-991",
                    }
                ],
                "achievements": ["1st Place National AI Hackathon"],
                "languages_spoken": ["English", "Tamil"],
            },
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 3. Upload profile photo and retrieve it
    up_photo = client.post(
        "/api/v1/auth/me/photo",
        headers=headers,
        files={"file": ("avatar.png", b"\x89PNG\r\n\x1a\nfakeimgbytes", "image/png")},
    )
    assert up_photo.status_code == 200
    profile_data = up_photo.json()["profile"]
    assert profile_data["photo_url"]
    assert profile_data["completeness_score"] >= 80
    assert profile_data["dossier"]["certifications"][0]["name"].startswith("Microsoft Certified")

    fetched_photo = client.get(profile_data["photo_url"])
    assert fetched_photo.status_code == 200
    assert fetched_photo.content.startswith(b"\x89PNG")

    # 4. Verify Dashboard reflects profile skills & AI prompt receives full dossier context
    dash = client.get("/api/v1/dashboard/summary", headers=headers)
    assert dash.status_code == 200
    assert "Power BI" in dash.json()["resume_status"]["skills"]

    sess = client.post(
        "/api/v1/interviews",
        headers=headers,
        json={"title": "Dossier Verification Mock", "interview_mode": "technical"},
    )
    assert sess.status_code == 201
    sid = sess.json()["id"]

    with patch("app.api.interviews.generate_ai_turn", new=AsyncMock(return_value={"configured": True, "provider": "gemini", "reply": "Hello Rizwan", "error": None})) as mocked_turn:
        st = client.post(f"/api/v1/interviews/{sid}/start-turn", headers=headers)
        assert st.status_code == 200
        sys_prompt_used = mocked_turn.call_args.args[0]
        assert "Aegis AI Firewall" in sys_prompt_used
        assert "Fabric Analytics Engineer" in sys_prompt_used
        assert "Nexus Cloud Labs" in sys_prompt_used
        assert "Achariya College of Engineering" in sys_prompt_used
        assert "National AI Hackathon" in sys_prompt_used


def test_group_discussion_admin_company_crud_and_smtp(client: TestClient):
    from app.agents.panel_orchestrator import select_gd_peer
    from app.services.email_service import send_verification_email

    assert select_gd_peer(0).role_title == "Data & Feasibility Peer"
    assert select_gd_peer(1).role_title == "Product & Strategy Peer"
    assert select_gd_peer(2).role_title == "Architecture & Risk Peer"

    # SMTP transactional sender works when configured
    with patch("app.services.email_service.get_settings") as mock_s, patch("smtplib.SMTP") as mock_smtp:
        mock_s.return_value.SMTP_HOST = "smtp.example.com"
        mock_s.return_value.SMTP_PORT = 587
        mock_s.return_value.SMTP_USER = "mailer@interviewx.ai"
        mock_s.return_value.SMTP_PASSWORD = "secret"
        mock_s.return_value.SMTP_FROM = "noreply@interviewx.ai"
        mock_s.return_value.SMTP_USE_TLS = True
        mock_s.return_value.FRONTEND_URL = "http://localhost:5173"
        sent = send_verification_email("user@interviewx.ai", "Rizwan", "tok-abc")
        assert sent is True
        mock_smtp.return_value.__enter__.return_value.send_message.assert_called_once()

    # Admin company CRUD
    admin_login = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@interviewx.ai", "password": "AdminInterviewX@2026"},
    )
    assert admin_login.status_code == 200
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    created = client.post(
        "/api/v1/admin/companies",
        headers=admin_headers,
        json={
            "name": "Zoho Corp",
            "industry": "Enterprise SaaS",
            "interview_style": "System Programming & Low-Level Design",
            "focus_areas": ["C++ / Java", "Data Structures", "DBMS"],
            "description": "Practice template inspired by Zoho engineering rounds.",
        },
    )
    assert created.status_code == 200
    cid = created.json()["id"]

    deleted = client.delete(f"/api/v1/admin/companies/{cid}", headers=admin_headers)
    assert deleted.status_code == 200
    assert deleted.json()["id"] == cid

    # Group Discussion session turn
    gd_sess = client.post(
        "/api/v1/interviews",
        headers=admin_headers,
        json={"title": "AI Governance Group Discussion", "interview_mode": "group_discussion"},
    )
    assert gd_sess.status_code == 201
    gsid = gd_sess.json()["id"]
    with patch("app.api.interviews.generate_ai_turn", new=AsyncMock(return_value={"configured": True, "provider": "gemini", "reply": "Let us inspect ROI.", "error": None})) as mocked_gd:
        r = client.post(f"/api/v1/interviews/{gsid}/start-turn", headers=admin_headers)
        assert r.status_code == 200
        assert "GROUP DISCUSSION (GD) MULTI-PEER SIMULATION ACTIVE" in mocked_gd.call_args.args[0]


def test_tavus_persona_creation_uses_interviewer_role_and_caches():
    import asyncio
    from types import SimpleNamespace
    from unittest.mock import AsyncMock, MagicMock, patch
    from app.services import avatar_provider

    interviewer = SimpleNamespace(
        slug="claire-test-host",
        name="Claire Bennett (AI)",
        role_title="HR Manager",
        specialty="Behavioral & Leadership Evaluation",
    )

    mock_get_resp = MagicMock()
    mock_get_resp.status_code = 200
    mock_get_resp.json.return_value = {"data": []}

    mock_post_resp = MagicMock()
    mock_post_resp.status_code = 200
    mock_post_resp.json.return_value = {"persona_id": "p_custom_claire_123"}

    mock_client = MagicMock()
    mock_client.get = AsyncMock(return_value=mock_get_resp)
    mock_client.post = AsyncMock(return_value=mock_post_resp)

    mem_store: dict[str, dict] = {}
    with (
        patch.object(avatar_provider.cache_service, "get_json", side_effect=lambda k: mem_store.get(k)),
        patch.object(avatar_provider.cache_service, "set_json", side_effect=lambda k, v, ttl_seconds=3600: mem_store.__setitem__(k, v)),
    ):
        first_id = asyncio.run(
            avatar_provider._get_or_create_interviewer_persona(
                mock_client, {"x-api-key": "tvs_key_test"}, interviewer, "r9d30b0e55ac"
            )
        )
        second_id = asyncio.run(
            avatar_provider._get_or_create_interviewer_persona(
                mock_client, {"x-api-key": "tvs_key_test"}, interviewer, "r9d30b0e55ac"
            )
        )

    assert first_id == "p_custom_claire_123"
    assert second_id == "p_custom_claire_123"
    mock_client.post.assert_awaited_once()
    sent_json = mock_client.post.call_args.kwargs["json"]
    assert sent_json["default_replica_id"] == "r9d30b0e55ac"
    assert sent_json["layers"]["tts"]["tts_engine"] == "tavus-auto"
    assert "Claire Bennett" in sent_json["system_prompt"]


def test_database_url_normalizes_postgres_scheme():
    from sqlalchemy import create_engine
    from app.database.session import normalize_database_url

    norm = normalize_database_url("postgres://user:pass@dpg-host/interviewx")
    assert norm == "postgresql://user:pass@dpg-host/interviewx"
    assert normalize_database_url("sqlite:///./interviewx.db") == "sqlite:///./interviewx.db"
    # Verify SQLAlchemy loads the psycopg driver without ModuleNotFoundError
    pg_engine = create_engine(norm)
    assert pg_engine.dialect.driver == "psycopg"


def test_architecture_review_and_answer_upgrader(client: TestClient):
    from unittest.mock import AsyncMock, patch

    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "architect@interviewx.ai",
            "full_name": "Architect Tester",
            "password": "StrongPassword!2026",
        },
    )
    assert reg.status_code == 201
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # Test topology-aware System Design Whiteboard AI review
    with patch(
        "app.api.architecture.generate_ai_turn",
        new=AsyncMock(return_value={"configured": False, "provider": "none", "reply": None, "error": None}),
    ):
        arch = client.post(
            "/api/v1/architecture/review",
            headers=headers,
            json={
                "prompt_title": "AI Video Gateway",
                "nodes": [
                    {"id": "n1", "kind": "gateway", "label": "API Gateway", "x": 10, "y": 20},
                    {"id": "n2", "kind": "database", "label": "PostgreSQL", "x": 200, "y": 20},
                ],
                "edges": [{"id": "e1", "source": "n1", "target": "n2", "protocol": "SQL"}],
                "notes": "Single region test",
            },
        )
    assert arch.status_code == 200
    arch_body = arch.json()
    assert 0 <= arch_body["scalability_score"] <= 100
    assert any("Single primary database" in spof for spof in arch_body["single_points_of_failure"])

    # Create interview, record a candidate answer, and test 1-Click Staff Answer Rewriter
    sess = client.post(
        "/api/v1/interviews",
        headers=headers,
        json={"title": "Staff Design Mock", "interview_mode": "system_design"},
    )
    assert sess.status_code == 201
    sid = sess.json()["id"]

    with patch(
        "app.api.interviews.generate_ai_turn",
        new=AsyncMock(return_value={"configured": True, "provider": "gemini", "reply": "Got it, explain caching.", "error": None}),
    ):
        msg = client.post(
            f"/api/v1/interviews/{sid}/message",
            headers=headers,
            json={"text": "We used Redis in front of Postgres to cache hot keys."},
        )
        assert msg.status_code == 200

    mock_upgrade = '{"rewrites": [{"question": "Opening prompt", "candidate_answer": "We used Redis...", "executive_rewrite": "I placed a write-through Redis cluster ahead of PostgreSQL, cutting p99 reads from 85ms to 4ms.", "why_better": "Adds latency telemetry and cluster pattern."}]}'
    with patch(
        "app.api.interviews.generate_ai_turn",
        new=AsyncMock(return_value={"configured": True, "provider": "gemini", "reply": mock_upgrade, "error": None}),
    ):
        up = client.post(f"/api/v1/interviews/{sid}/upgrade-answers", headers=headers)
    assert up.status_code == 200
    assert up.json()["rewrites"][0]["executive_rewrite"].startswith("I placed")


def test_websocket_webrtc_signaling_and_realtime_token_gate(client: TestClient):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "webrtc@interviewx.ai",
            "full_name": "WebRTC Tester",
            "password": "StrongPassword!2026",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    sess = client.post(
        "/api/v1/interviews",
        headers=headers,
        json={"title": "WebRTC Media Room", "interview_mode": "technical"},
    )
    assert sess.status_code == 201
    sid = sess.json()["id"]

    # OpenAI Realtime token endpoint handles missing key cleanly
    with patch("app.services.avatar_provider.get_settings") as mock_s:
        mock_s.return_value.OPENAI_API_KEY = ""
        rt = client.post(f"/api/v1/interviews/{sid}/realtime-token", headers=headers)
        assert rt.status_code == 200
        assert rt.json()["configured"] is False

    # WebSocket control plane acknowledges WebRTC candidate media publishing
    with client.websocket_connect(f"/ws/interview/{sid}?token={token}") as ws:
        hello = ws.receive_json()
        assert hello["type"] == "connected"
        ws.send_json(
            {
                "type": "webrtc_offer",
                "sdp_len": 1240,
                "video_published": True,
                "audio_published": True,
                "ice_state": "connected",
            }
        )
        ack = ws.receive_json()
        assert ack["type"] == "webrtc_offer_ack"
        assert ack["video_published"] is True
        assert ack["audio_published"] is True


def test_maintenance_mode_blocks_public_and_api_access(client: TestClient):
    with patch("app.main.get_settings") as mock_s:
        mock_s.return_value.MAINTENANCE_MODE = True
        assert client.get("/health").status_code == 200
        blocked_hosts = client.get("/api/v1/interviewers")
        assert blocked_hosts.status_code == 503
        assert blocked_hosts.json()["maintenance_mode"] is True
        blocked_login = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@interviewx.ai", "password": "AdminInterviewX@2026"},
        )
        assert blocked_login.status_code == 503
