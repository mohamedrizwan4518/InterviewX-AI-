<div align="center">

# InterviewX AI

### *"Face the Interview. Master the Experience. Get Hired."*

**Enterprise AI-Powered Real-Time Corporate Video Interview Platform**

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20WebSockets-009688?style=for-the-badge&logo=fastapi&logoColor=white)](./backend)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-2563EB?style=for-the-badge&logo=react&logoColor=white)](./frontend)
[![Tailwind CSS](https://img.shields.io/badge/UI-Tailwind%20CSS-0EA5E9?style=for-the-badge&logo=tailwindcss&logoColor=white)](./frontend)
[![Docker](https://img.shields.io/badge/Deploy-Docker%20%2B%20Render%20%2B%20Vercel-2496ED?style=for-the-badge&logo=docker&logoColor=white)](./docker-compose.yml)
[![CI](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-10B981?style=for-the-badge&logo=githubactions&logoColor=white)](./.github/workflows/ci.yml)

[Quick Start](#-quick-start-local) • [Screenshots](#-live-platform-screenshots) • [Architecture](#-system-architecture) • [Features](#-key-features) • [Deployment](./DEPLOYMENT.md)

</div>

---

## Overview

**InterviewX AI** is a full-stack, production-oriented corporate interview simulation platform modeled after **Microsoft Teams** and **Google Meet**. Instead of static questionnaires or toy chatbots, candidates meet **photorealistic AI-generated human interviewers** over real-time **WebRTC & WebSockets**, defend claims from their uploaded **PDF/DOCX resumes**, solve algorithmic and SQL problems inside an **isolated Monaco Live Coding Studio**, and receive **rubric-based evaluation scorecards, downloadable PDF reports, and an AI Career Coach roadmap**.

> **Ethical AI Guarantee:** Every interviewer is transparently labeled **AI-Generated**, no real person's likeness is simulated without authorization, recording is strictly opt-in with explicit consent, and no claims of inferring honesty or personality from facial appearance are ever made.

---

## Live Platform Screenshots

### 1. Enterprise Dark Navy Landing Experience
![InterviewX AI Hero](./docs/screenshots/01-landing-hero.png)

### 2. Interactive Meeting Workspace & Cross-Questioning Preview
![InterviewX AI Workspace Preview](./docs/screenshots/02-landing-workspace.png)

### 3. Candidate Command Center & Resume/JD Intelligence
Real-time provider readiness pills, interview score trends, PDF/DOCX resume completeness scoring, and Job Description skill-gap analysis.
![Candidate Dashboard](./docs/screenshots/03-candidate-dashboard.png)

### 4. Real-Time Video Interview Room + Isolated Monaco Coding Studio
Teams/Meet-style stage featuring multi-agent **Panel Mode** tiles, live conversational state (`Idle`, `Speaking`, `Listening`, `Thinking`, `Interrupted`, `Reconnecting`), Web Audio VAD barge-in interruption, consent-gated recording, and a split **Monaco Editor** connected to the isolated execution sandbox (`Python`, `JavaScript`, `Java`, `C++`, `SQL`).
![Interview Room and Coding Studio](./docs/screenshots/04-interview-room-coding.png)

### 5. Performance Analytics, Weak-Topic Diagnostics & PDF Reports
![Analytics and PDF Reports](./docs/screenshots/05-analytics.png)

---

## How Everything Works

```mermaid
flowchart LR
    Candidate["Candidate Browser (React + WebRTC + VAD + Monaco)"]
    API["FastAPI Gateway & WebSocket Orchestrator (:8000)"]
    Sandbox["Isolated Code Sandbox (:8090)"]
    DB["PostgreSQL / SQLite + Alembic"]
    Cache["Redis Cache"]
    Vector["Qdrant Vector RAG"]
    LLM["Gemini 3.5 / OpenAI Realtime & Failover"]
    Avatar["Tavus CVI / HeyGen LiveAvatar / Simli"]

    Candidate <-->|"REST + WSS + WebRTC"| API
    API -->|"HTTP Execute (Isolated)"| Sandbox
    API <--> DB
    API <--> Cache
    API <--> Vector
    API <--> LLM
    API <-->|"Ephemeral Token / Room URL"| Avatar
    Avatar -->|"Photorealistic WebRTC Stream"| Candidate
```

1. **Resume & Job Description Ingestion (`PyMuPDF` + `python-docx` + Qdrant RAG):**
   Candidates upload a PDF or DOCX resume and optionally paste a target JD. The backend extracts skills, projects, and experience, computes JD skill gaps, and indexes chunks into **Qdrant** (with automatic local cosine fallback when running outside Docker).
2. **Photorealistic Avatar & Voice Session Minting:**
   Master API keys stay strictly on the FastAPI backend. When an interview starts, the backend mints an ephemeral room/token from **Tavus CVI**, **HeyGen LiveAvatar**, or **Simli** (or OpenAI Realtime) and passes only the safe session stream URL/token to the browser.
3. **Real-Time Conversational State Machine & Barge-In (`/ws/interview/{id}`):**
   The WebSocket room tracks `idle → thinking → speaking → listening → interrupted`. Browser Web Audio VAD detects when the candidate speaks over the AI and dispatches an `interrupt` event so the AI yields the floor naturally.
4. **Adaptive Multi-Agent Panel & Coding Studio:**
   In **Panel Mode**, specialized agents (**HR Manager**, **Technical Lead**, **Senior Engineer**, **Hiring Manager**) rotate turns using shared session memory. In **Coding Studio**, candidate code runs inside the **separate isolated sandbox service** (`infrastructure/sandbox/runner.py`) with automated test cases and AI time/space complexity review.
5. **Evaluation, Replay & Career Coaching:**
   Ending an interview closes any active Tavus stream, scores the transcript across 5 transparent rubrics, builds a **downloadable PDF scorecard** (`PyMuPDF`), links optional consent-based WebM recordings on `/replay/:id`, and feeds weak topics into the **Personal AI Career Coach**.

---

## Key Features

| Module | Capabilities |
| :--- | :--- |
| **Video Interview Room** | Meet/Teams layout, camera/mic permissions, screen sharing, live captions, VAD automatic barge-in + manual Interrupt, tabbed Transcript / Answer / Question History / Scratch Notes sidebar |
| **Photorealistic Avatars** | Unified broker supporting **Tavus CVI**, **HeyGen LiveAvatar**, and **Simli** with automatic stock replica/face discovery & transparent unconfigured-state disclosures |
| **Conversational AI Brain** | Dynamic follow-up & resume cross-questioning powered by **Google Gemini (`gemini-3.5-flash-lite`)** and **OpenAI** with automatic quota failover |
| **14 Interview Modes** | HR, Technical, Managerial, Resume-Based, Project-Based, Company-Specific (14 seeded templates), Coding, System Design, Stress, Panel, Group Discussion, Case Study, Final HR, Complete Recruitment |
| **Live Coding Studio** | Monaco Editor + isolated execution microservice supporting **Python, JavaScript, Java, C++, SQL**, custom stdin, test cases, and AI complexity review |
| **Analytics & Replay** | Score trends over time, recurring weak-topic tracking, downloadable **PDF reports**, consent-only `MediaRecorder` playback, delete recording, and 30-day auto-purge |
| **AI Career Coach** | Personalized daily tasks, weekly study milestones, weak-topic focus, resume tips, and target role recommendations |
| **Multilingual UI** | Live language switcher across **English**, **தமிழ் (Tamil)**, and **हिन्दी (Hindi)** |
| **Security & Admin** | Bcrypt passwords, JWT + rotating refresh tokens, email verification, password reset, rate limiting, privacy-preserving Admin Console (`/admin`), and Alembic migrations |

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Zustand, React Router, TanStack Query, Monaco Editor, Lucide React
- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, WebSockets, PyMuPDF, python-docx, httpx, PyJWT, bcrypt
- **AI & Avatar APIs:** Google GenAI (`google-genai`), OpenAI API, Tavus CVI, HeyGen LiveAvatar, Simli
- **Data & Infrastructure:** PostgreSQL (SQLite local fallback), Redis (in-memory fallback), Qdrant Vector DB, Docker & Docker Compose, GitHub Actions CI

---

## Quick Start (Local)

### Option 1: One-Click Launcher (Windows)
1. Copy `.env.example` to `.env` and add your keys (`GEMINI_API_KEY`, `TAVUS_API_KEY`, etc.).
2. Double-click **`start-interviewx.bat`** — it launches the Isolated Code Sandbox (`8090`), FastAPI Backend (`8000`), and Vite Frontend (`5173`), then opens `http://localhost:5173`.

### Option 2: Manual Setup
```bash
# 1. Configure environment
cp .env.example .env

# 2. Start Isolated Code Sandbox (Port 8090)
cd infrastructure/sandbox
../../backend/.venv/Scripts/python.exe -m uvicorn runner:app --port 8090

# 3. Start FastAPI Backend (Port 8000)
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# 4. Start Frontend (Port 5173)
cd frontend
npm install
npm run dev
```

### Option 3: Docker Compose (Full Stack)
```bash
docker compose up --build
```
Starts `postgres`, `redis`, `qdrant`, `code-sandbox`, `backend`, and `frontend`.

---

## Testing & Verification

```bash
# Backend integration & sandbox tests (6/6 passing)
cd backend && .venv\Scripts\python.exe -m pytest -v

# Frontend TypeScript check, production build & Vitest
cd frontend && npm run build && npm test
```

---

## Project Structure

```text
interviewx-ai/
├── backend/
│   ├── alembic/                  # Database schema migrations
│   ├── app/
│   │   ├── agents/               # Multi-agent panel orchestrator
│   │   ├── ai/                   # Gemini / OpenAI engine + failover + rubric scoring
│   │   ├── api/                  # Auth, Interviews, Replay, Coding, Analytics, Coach, Admin, Billing
│   │   ├── core/                 # Config, JWT security, RBAC & rate limiting
│   │   ├── database/             # SQLAlchemy engine & seeders
│   │   ├── models/               # ORM entities
│   │   ├── resume/               # PyMuPDF & python-docx extraction + JD matching
│   │   ├── services/             # Tavus/LiveAvatar/Simli broker, Qdrant RAG, Redis cache, retention
│   │   └── websocket/            # Real-time interview room WebSocket state machine
│   └── tests/                    # Automated pytest suite
├── frontend/
│   └── src/
│       ├── components/           # Navbar, ProtectedRoute, Monaco CodingStudioPanel
│       ├── i18n/                 # English, Tamil, Hindi UI translations
│       ├── pages/                # Landing, Auth, Dashboard, InterviewRoom, Replay, Analytics, Coach, Admin, Billing, Settings
│       ├── services/             # Axios JWT refresh interceptor & WS URL builder
│       └── stores/               # Zustand auth & UI stores
├── infrastructure/
│   ├── nginx.conf                # Production reverse proxy
│   └── sandbox/                  # Isolated multi-language code execution service
├── docs/screenshots/             # Live platform screenshots
├── docker-compose.yml            # Full multi-container orchestration
├── render.yaml                   # Render cloud blueprint
├── DEPLOYMENT.md                 # Cloud deployment guide
└── DEVELOPMENT_STATUS.md         # Phase completion & test log
```
