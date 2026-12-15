# AURELIA PREP
## AI-Powered Real-Time Corporate Interview Simulation Platform
### Project Report & Technical Specification

---

**Project Title:** Aurelia Prep (*formerly InterviewX AI*)  
**Tagline:** *Face the Interview. Master the Experience. Get Hired.*  
**Live Frontend Deployment (Vercel):** https://aurelia-prep.vercel.app  
**Live Backend API Deployment (Render):** https://interviewx-backend-kuly.onrender.com  
**Source Code Repository:** https://github.com/mohamedrizwan4518/InterviewX-AI-  
**Prepared By:** Mohamed Rizwan / Techosis Engineering  
**Date:** December 15, 2026  

---

## 1. Executive Summary & Conceptual Vision

### 1.1 Problem Statement
Technical and non-technical candidates frequently fail real corporate interviews not because they lack foundational knowledge, but because existing preparation tools rely on static question banks and plain text chatbots. Those tools fail to simulate:
- Real-time conversational pressure, turn-taking, and vocal interruptions inside a video conferencing environment.
- Deep contextual cross-questioning grounded directly in the candidate's own resume projects and target job description.
- Multi-domain assessment combining spoken communication clarity, live code execution, and system design whiteboarding within a single integrated workflow.

### 1.2 Conceptual Solution: Aurelia Prep
**Aurelia Prep** is a full-stack, multi-agent, real-time AI interview simulation platform designed around a Microsoft Teams and Google Meet style video conferencing room. Rather than relying on prerecorded video loops or static forms, Aurelia Prep integrates:
1. **Photorealistic Streaming AI Interviewers** (Tavus CVI WebRTC, HeyGen LiveAvatar, and Simli integration) paired with explicit AI-generated disclosure, custom corporate personas, and distinct gender- and accent-matched voices across 12 hosts.
2. **Real-Time Interruptible Conversation (VAD Barge-In)** over WebSockets and REST fallback, allowing candidates to speak naturally, receive live interim transcription, and interrupt the interviewer mid-sentence.
3. **Resume & Job Description Intelligence (RAG)** using PyMuPDF, `python-docx`, and Qdrant vector retrieval to verify skills, surface JD gaps, and ask follow-up architectural questions tailored to what the candidate actually built and stated.
4. **Live Coding & Interactive System Design Studio** featuring Monaco Editor (`Python`, `JavaScript`, `Java`, `C++`, `SQL`) executed inside an isolated microservice sandbox (`:8090`) alongside a drag-and-connect **System Design Whiteboard** with AI Staff Architect SPOF (Single Point of Failure) review.
5. **Real-Time Speech Telemetry & Post-Interview Diagnostics** providing live WPM pace, filler-word radar, STAR + metrics detection, transparent 5-category rubric scorecards, **1-Click AI Staff Answer Rewrites**, downloadable PDF reports, and shareable PNG Readiness Cards.

---

## 2. System Architecture & Data Flow

```text
+-------------------------------------------------------------------------+
|                    CLIENT TIER (React 18 + TypeScript + Vite)           |
|  - Landing Scroll Cinema   - Spatial Candidate Dashboard (3 Modes)      |
|  - Meet/Teams Video Room   - Monaco Coding Studio & System Whiteboard   |
|  - SpeechRecognition + VAD - Live Speech Clarity HUD (WPM/Fillers/STAR) |
+---------------------------+--------------------------+------------------+
                            | HTTPS (REST API)         | WSS (Full-Duplex)
                            v                          v
+-------------------------------------------------------------------------+
|                 API & ORCHESTRATION TIER (FastAPI + Uvicorn)            |
|  - JWT Auth (Access + Refresh) & Consent-Gated Recording Controls       |
|  - Adaptive Interview Engine + Multi-Agent Panel & GD Orchestrator      |
|  - Resume Parser (PyMuPDF / python-docx) + JD Skill-Gap Matcher         |
|  - System Design Topology Analyzer & Staff Answer Upgrader              |
+-----+---------------+----------------+-----------------+----------------+
      |               |                |                 |
      v               v                v                 v
+-----------+   +-----------+   +--------------+   +--------------------+
| PostgreSQL|   |   Qdrant  |   | LLM & Avatar |   | Isolated Code      |
| / SQLite  |   | Vector DB |   | Brokers      |   | Sandbox (:8090)    |
| + Redis   |   | (RAG)     |   | Gemini 3.5   |   | Subprocess Runner  |
|           |   |           |   | OpenAI /     |   | Python/JS/Java/    |
| 21 Tables |   | Chunks    |   | Tavus CVI    |   | C++/SQLite         |
+-----------+   +-----------+   +--------------+   +--------------------+
```

### Key Architectural Principles
- **Separation of Execution:** Candidate code never executes inside the main FastAPI server process. Requests are forwarded over HTTP to `infrastructure/sandbox/runner.py`, which enforces timeouts and per-language isolation.
- **Provider Abstraction & Failover:** LLM generation supports Google Gemini (`google-genai`, model `gemini-3.5-flash-lite`) and OpenAI (`gpt-4o-mini` / Realtime WebRTC), with automatic cross-provider failover when credentials or quotas dictate.
- **Non-Blocking Real-Time Path:** Resume text extraction and embedding indexing occur during upload; live WebSocket turns retrieve compact context without blocking audio/video turn-taking.

---

## 3. Technical Specification

### 3.1 Technology Stack (Observed Project Dependencies)

| Layer | Technologies & Packages |
|---|---|
| **Frontend UI** | React `18.3.1`, TypeScript `5.6.3`, Vite `6.0.1`, Tailwind CSS `3.4.15`, Framer Motion `11.11.17`, Lucide React `0.460.0` |
| **State & Routing** | React Router DOM `6.28.0`, TanStack Query `5.60.0`, Zustand `5.0.1`, Axios `1.7.7` |
| **Coding Editor** | `@monaco-editor/react` `4.7.0` |
| **Backend Framework** | Python `3.12`, FastAPI `>=0.115.0`, Uvicorn `>=0.32.0`, Pydantic `>=2.9.0`, Pydantic Settings `>=2.6.0` |
| **Database & Caching** | SQLAlchemy `>=2.0.35` (`2.1.10`), Alembic `>=1.14.0`, `psycopg[binary]>=3.2.0`, `psycopg2-binary>=2.9.9`, PostgreSQL 18 (Prod) / SQLite (Dev), Redis `>=5.2.0` |
| **Vector RAG & Docs** | Qdrant Vector DB (`app/services/vector_rag.py`), PyMuPDF `>=1.24.0`, `python-docx>=1.1.2` |
| **AI & Real-Time Video** | `google-genai>=1.0.0` (Gemini), `openai>=1.55.0`, `httpx>=0.27.0`, Tavus CVI (`/v2/personas`, `/v2/conversations`), LiveAvatar, Simli |
| **Security & Auth** | `PyJWT[crypto]>=2.9.0`, `bcrypt>=4.2.0`, `email-validator>=2.2.0` |
| **Testing & CI/CD** | `pytest>=8.3.0`, `pytest-asyncio>=0.24.0`, Vitest `2.1.5`, Docker, Render Blueprint (`render.yaml`), Vercel (`frontend/vercel.json`), GitHub Actions |

### 3.2 Backend Module Architecture (`backend/app/`)
- **`app/core/`:** `config.py` (environment-driven settings, CORS regex supporting `vercel.app` & `trycloudflare.com`), `security.py` (bcrypt password hashing, HS256 JWT access/refresh tokens, SHA-256 verification/reset tokens), `deps.py` (role guards for `candidate` and `admin`).
- **`app/api/`:** Modular REST routers:
  - `auth.py`: Registration, login, token refresh, logout, email verification, password reset, candidate dossier/photo upload, and preferences.
  - `resumes.py`: PDF/DOCX parsing, skill extraction, completeness scoring, JD skill-gap analysis, and 14 company templates.
  - `interviews.py`: Session CRUD, Tavus persona/session creation, OpenAI Realtime token provisioning, adaptive turns, multi-round transitions, live coach hints, 1-click answer rewriter (`/upgrade-answers`), and post-interview rubric evaluation.
  - `architecture.py`: Interactive System Design graph validation (`/architecture/review`) combining deterministic SPOF/bottleneck heuristics with AI Staff Architect evaluation.
  - `coding.py`: Coding problems catalog, sandbox health verification, and isolated test execution.
  - `analytics.py`: Cross-session overview metrics and PyMuPDF-generated downloadable PDF reports.
  - `coach.py`: Personalized weekly roadmap generation, 60-second Arena timed voice drills, and STAR story vault.
  - `replay.py`: Consent-enforced (`403` without consent) `MediaRecorder` upload/playback/deletion.
  - `admin.py`, `dashboard.py`, `billing.py`: User/company management, provider readiness telemetry, and feature-flagged (`BILLING_ENABLED=false` during free launch) Razorpay INR HMAC + Direct UPI architecture.
- **`app/agents/`:** `panel_orchestrator.py` coordinating multi-agent Panel interviews (HR Manager, Technical Lead, Senior Engineer, Hiring Manager) and 3-peer Group Discussions without question repetition via shared session history.
- **`app/websocket/`:** `interview_ws.py` implementing `/ws/interview/{session_id}` with JWT query validation, conversational states (`idle`, `speaking`, `listening`, `thinking`, `interrupted`, `reconnecting`), and barge-in interruption handling.

### 3.3 Database Schema (21 SQLAlchemy ORM Models in `app/models/entities.py`)
1. `User` — Accounts, roles (`candidate` / `admin`), verification state, password hashes.
2. `RefreshToken` — Revocable hashed refresh token sessions.
3. `CandidateProfile` — Headline, target role/company, experience years, weak skills, prep queue.
4. `CandidateDossier` — Photo, links, structured education, experience, projects, certifications, achievements, completeness score.
5. `UserPreferences` — Language, accessibility captions, interviewer preferences, retention window.
6. `Resume` — Uploaded file metadata, extracted JSON structure, completeness score.
7. `ResumeSkill` — Normalized extracted skills with categories.
8. `Company` — Selectable corporate interview templates (Google, Microsoft, Amazon, IBM, Deloitte, JPMorgan Chase, TCS, Infosys, Wipro, Accenture, Capgemini, Cognizant, HCLTech, GlobalLogic).
9. `JobDescription` — Target role JD requirements and skill-match metrics.
10. `Interviewer` — 12 seeded male and female AI interviewers with role titles, accents, personalities, and Tavus preview media.
11. `InterviewSession` — Mode (14 modes), difficulty, language, duration, consent flags, panel flag, conversational state.
12. `InterviewRound` — Multi-round progression state.
13. `InterviewQuestion` — Ordered generated questions and source tags.
14. `CandidateAnswer` — Candidate turn records.
15. `TranscriptEntry` — Timestamped speaker-attributed dialogue history.
16. `InterviewEvaluation` — 5-category scores, strengths, weaknesses, missing concepts, recommendations.
17. `CodingSubmission` — Language, source code, passed/total cases, execution output.
18. `CareerLearningPlan` — Weak topics, daily tasks, weekly roadmap, resume improvement tips.
19. `StarStory` — Saved STAR framework stories with polished executive hooks.
20. `InterviewRecording` — Consent-gated video files with configurable `retention_days` auto-purge.
21. `PaymentTransaction` — INR Razorpay/UPI audit model (dormant when `BILLING_ENABLED=false`).

### 3.4 Key Engineering Innovations
- **Automated Per-Interviewer Tavus Persona Provisioning:** Instead of binding every interview to one generic avatar persona, `_get_or_create_interviewer_persona()` checks Redis/in-memory cache and provisions dedicated Tavus `/v2/personas` configured with `tts_engine: "tavus-auto"` and host-specific corporate interview prompts.
- **Resilient Continuous Voice Pipeline:** `InterviewRoomPage.tsx` pauses `SpeechRecognition` when the AI speaks (`ignoreRecEndRef`) to prevent acoustic self-capture, continuously restarts mic recognition across natural pauses, renders live interim transcripts with a `1.5s` silence auto-submit timer, and falls back to REST `POST /message` whenever WebSocket state is non-open.
- **Zero-Latency Client Speech Telemetry (`speechTelemetry.ts`):** Computes Words-Per-Minute pace, filler-word radar (`um/uh`, `like`, `basically`, `actually`, `you know`), and live STAR + quantitative metrics badges as the candidate speaks.
- **Interactive System Design Whiteboard (`SystemDesignCanvas.tsx`):** Drag-and-drop distributed system nodes with animated SVG protocol arrows (`gRPC`, `WSS`, `WebRTC`, `SQL`, `RESP`) evaluated by `/api/v1/architecture/review`.
- **1-Click Staff Answer Rewriter & PNG Readiness Card (`readinessCard.ts`):** Transforms session transcripts into side-by-side Staff-level answer upgrades and exports 1200x630 shareable PNG readiness scorecards.

### 3.5 Security, Privacy & Ethical AI Controls
- **No Frontend Secrets:** All LLM (`GEMINI_API_KEY`, `OPENAI_API_KEY`) and Avatar (`TAVUS_API_KEY`) keys reside strictly in backend environment variables; clients receive ephemeral session/stream URLs only.
- **Password & Upload Hygiene:** Passwords are salted and hashed with `bcrypt`. Uploads validate `.pdf`/`.docx` extensions and max file size (`10 MB`).
- **Consent-First Recording:** Recording defaults to `false`; attempting to upload/fetch recordings without consent returns HTTP `403`. Expired recordings are purged automatically via `purge_expired_recordings`.
- **Ethical AI Transparency:** Every host is explicitly badged **AI-Generated Interviewer**. Evaluations grade technical correctness, communication structure, relevance, and problem-solving—never claiming to infer honesty or personality from facial appearance.

---

## 4. Verification, Testing & Live Deployment

### 4.1 Automated Test Results (Verified Post-Final Edits)
- **Backend (`pytest -v` in `backend/tests/test_api.py`):** **12 / 12 tests passed**, covering:
  - Health & provider readiness telemetry
  - JWT registration, login, refresh, logout, profile dossier & photo preview
  - PDF/DOCX resume ingestion, JD gap matching & live WebSocket interview turn flow
  - INR Razorpay HMAC-SHA256 & UPI architecture (when enabled)
  - RAG indexing, Redis cache graceful fallback, recording retention purge & admin CRUD
  - Isolated code sandbox `/execute` & multi-agent Panel / Group Discussion orchestration
  - Expanded 12-host roster, 60s Arena drills, STAR story vault, and live Coach Hints
  - Tavus persona creation caching, PostgreSQL URL scheme normalization & `psycopg` dialect loading
  - Interactive System Design graph SPOF review & 1-Click Staff Answer Rewriter
- **Frontend (`npm run build` & `npm test`):**
  - TypeScript strict compilation (`tsc -b`) and Vite production bundle succeeded cleanly.
  - Vitest (`frontend/src/api.test.ts`): **6 / 6 unit tests passed**, covering WebSocket URL construction, media path resolution, dossier payload cleanup, English/Tamil/Hindi translation parity, gender-matched voice selection (`selectVoice`), and Speech Telemetry WPM/filler/STAR analysis (`analyzeSpeechTurn`).

### 4.2 Production Cloud Architecture
- **Frontend (`Vercel`):** Deployed from `frontend/` with SPA rewrites (`frontend/vercel.json`) at **https://aurelia-prep.vercel.app**, auto-deploying on pushes to `main`.
- **Backend + Sandbox + PostgreSQL (`Render`):** Deployed via Infrastructure-as-Code Blueprint (`render.yaml`) running `interviewx-backend`, `interviewx-code-sandbox`, and managed `PostgreSQL 18` at **https://interviewx-backend-kuly.onrender.com**.
