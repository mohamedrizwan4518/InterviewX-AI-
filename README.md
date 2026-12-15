<div align="center">

<!-- Animated Header -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0B132B,45:1F1F24,80:D4AF37,100:F59E0B&height=220&section=header&text=INTERVIEWX%20AI&fontSize=68&fontColor=FAF8F5&animation=fadeIn&fontAlignY=38&desc=Face%20the%20Interview.%20Master%20the%20Experience.%20Get%20Hired.&descAlignY=62&descSize=17" width="100%"/>

<br>

<img src="frontend/public/interviewx-icon.svg" alt="InterviewX AI Logo" width="96" />

<br><br>

<!-- Typing Animation -->
<a href="https://github.com/mohamedrizwan4518/InterviewX-AI-">
<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=21&duration=3000&pause=1000&color=D4AF37&center=true&vCenter=true&width=780&lines=Photorealistic+Real-Time+AI+Interviewers;Microsoft+Teams+%26+Google+Meet+Video+Room;Resume+Intelligence+%26+Adaptive+Cross-Questioning;Isolated+Monaco+Coding+Studio+%26+PDF+Reports" alt="Animated typing introduction"/>
</a>

<br><br>

<!-- Project Badges -->
<img src="https://img.shields.io/badge/Domain-Generative%20%26%20Agentic%20AI-D4AF37?style=for-the-badge&logo=probot&logoColor=0B132B"/>
<img src="https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-F59E0B?style=for-the-badge&logo=react&logoColor=121214"/>
<img src="https://img.shields.io/badge/Backend-FastAPI%20%2B%20WebSockets-009688?style=for-the-badge&logo=fastapi&logoColor=white"/>
<img src="https://img.shields.io/badge/Avatars-Tavus%20%7C%20LiveAvatar%20%7C%20Simli-D97706?style=for-the-badge&logo=webrtc&logoColor=white"/>

<br>

<img src="https://img.shields.io/badge/Project-InterviewX%20AI-0B132B?style=flat-square"/>
<img src="https://img.shields.io/badge/LLMs-Gemini%203.5%20%7C%20OpenAI-10B981?style=flat-square"/>
<img src="https://img.shields.io/badge/Database-PostgreSQL%20%7C%20SQLite%20%7C%20Qdrant%20%7C%20Redis-D4AF37?style=flat-square"/>
<img src="https://img.shields.io/badge/Access-100%25%20Free%20Launch-00C853?style=flat-square"/>

<br><br>

### 🎥 Enterprise Real-Time Corporate AI Interview Simulation Platform

*A full-stack video interview platform powered by photorealistic streaming AI human interviewers, adaptive conversational memory, resume RAG intelligence, and isolated live coding evaluation.*

<br>

<a href="#-about-the-project">
<img src="https://img.shields.io/badge/Explore%20the%20Project-D4AF37?style=for-the-badge&logo=github&logoColor=0B132B"/>
</a>
<a href="#-getting-started">
<img src="https://img.shields.io/badge/Run%20Locally-F59E0B?style=for-the-badge&logo=python&logoColor=121214"/>
</a>

</div>

---

<div align="center">

## ⚡ THE MISSION

### Face the interview. Master every round. Get hired.

</div>

Static question banks and basic text chatbots do not prepare candidates for the pressure, pacing, interruptions, and technical cross-questioning of real corporate interviews.

**InterviewX AI** delivers a complete corporate interview simulation inside a **Microsoft Teams & Google Meet style video interface**—combining **photorealistic WebRTC human avatars (`@daily-co/daily-js`, `@heygen/liveavatar-web-sdk`, `simli-client`)**, **OpenAI Realtime WebRTC + Gemini voice failover**, **role-specific interviewer voices & personalities**, **voice activity detection (VAD) barge-in**, **PDF/DOCX resume cross-questioning**, **an isolated Monaco coding studio**, **interactive System Design Whiteboard**, and **transparent rubric evaluation reports**.

> **Our vision:** Give every candidate access to realistic, ethical, corporate-grade interview preparation—completely free during our open launch.

---

## 📑 Navigation

| Section | Description |
|:---|:---|
| 🎯 [Project Overview](#-about-the-project) | The problem and our full-stack approach |
| ✨ [Key Features](#-key-features) | Real-time voice, video, coding, and AI coaching |
| 🏗️ [Architecture](#️-system-architecture) | Full-stack workflow and provider broker |
| 🖥️ [Screenshots](#️-application-preview) | Live screenshots of the running platform |
| 🧰 [Technology Stack](#-technology-stack) | Frontend, backend, AI, and database stack |
| 📂 [Project Structure](#-project-structure) | Clean monorepo directory layout |
| 🚀 [Installation](#-getting-started) | One-click, manual, and Docker setup |
| 🧪 [Testing](#-testing) | Automated backend and frontend test suites |
| 🔐 [Security & Ethics](#-security--ethical-ai) | Privacy, consent, and AI transparency controls |
| 🗺️ [Deployment & Roadmap](#-deployment--future-roadmap) | Cloud hosting and future enhancements |

---

## 🎯 About the Project

### The Problem

Candidates preparing for technical, managerial, and HR interviews often struggle with:

- Basic mock tools that rely on static, scripted questions instead of listening to what the candidate actually said.
- Zero realistic video-conferencing pressure, turn-taking, or conversational interruption handling.
- Generic feedback scores that fail to pinpoint missing technical concepts from their resume or target job description.
- Unsafe coding playgrounds or fragmented tools split across multiple websites.

### Our Approach

**InterviewX AI** unifies the entire recruitment preparation lifecycle into one executive enterprise workspace—connecting real-time WebRTC avatar streaming, dynamic Gemini/OpenAI reasoning with automatic failover, Qdrant vector RAG, and an isolated multi-language code sandbox.

<div align="center">

| 🎥 Photorealistic Presence | 🧠 Adaptive Cross-Questioning | 📊 Transparent Diagnostics |
|:---:|:---:|:---:|
| Real-time WebRTC human avatars | Reads PDF/DOCX resumes & JDs | 5-category rubric scorecards |
| Natural VAD barge-in & states | Probes architecture & trade-offs | Downloadable PDF & Replay |

</div>

---

## ✨ Key Features

<table>
<tr>
<td width="50%" valign="top">

### 🎥 Teams / Meet Video Interview Room

Real-time WebSocket & WebRTC meeting workspace with camera/mic controls, screen sharing, live captions, network status, and conversational states (`Idle`, `Speaking`, `Listening`, `Thinking`, `Interrupted`, `Reconnecting`).

### 🧑‍💼 Photorealistic AI Interviewers

Select from **6 AI-generated corporate personas** (Male & Female HR Managers, Senior Technical Engineers, Engineering & Hiring Managers) streamed via **Tavus CVI**, **HeyGen LiveAvatar**, or **Simli**.

### 📄 Resume & JD Intelligence (RAG)

Parses PDF (`PyMuPDF`) and DOCX (`python-docx`) resumes, computes completeness, compares skills against Job Descriptions, and retrieves context via **Qdrant** (with local cosine fallback).

### 💻 Isolated Monaco Coding Studio

Split-screen **Monaco Editor** supporting **Python, JavaScript, Java, C++, and SQL** with automated test cases, custom stdin, and AI time/space complexity review—executed in a **separate sandbox microservice**.

</td>
<td width="50%" valign="top">

### 👥 Multi-Agent Interview Panel

Coordinated **4-agent panel** (**HR Manager**, **Technical Lead**, **Senior Engineer**, **Hiring Manager**) rotating turns through shared session memory without repeating questions.

### 🏢 14 Modes & Company Templates

Covers HR, Technical, Managerial, Resume-Based, Project-Based, Coding, System Design, Stress, Panel, Group Discussion, Case Study, and company templates (Google, Microsoft, Amazon, IBM, JPMorgan Chase, etc.).

### 📊 Analytics, PDF Reports & Replay

Tracks performance trends and recurring weak topics, generates **downloadable PDF reports**, and supports consent-only `MediaRecorder` video replay with 30-day retention auto-purge.

### 🧭 AI Career Coach & Multilingual UI

Generates personalized daily tasks, weekly study milestones, and resume tips, with live UI switching across **English**, **தமிழ் (Tamil)**, and **हिन्दी (Hindi)**.

</td>
</tr>
</table>

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    A["👤 Candidate Browser (React + TypeScript + WebRTC + VAD + Monaco)"] --> B["⚡ FastAPI Gateway & WebSocket Room (:8000)"]

    B --> C["📄 Resume & JD RAG Engine (PyMuPDF + python-docx)"]
    C --> D["🔎 Qdrant Vector DB (with Cosine Fallback)"]

    B --> E["🧠 AI Interview & Coach Engine (Gemini 3.5 / OpenAI Failover)"]
    E --> F["👥 Multi-Agent Panel Orchestrator"]

    B --> G["🎥 Avatar Token Broker (Tavus CVI / LiveAvatar / Simli)"]
    G --> A

    B --> H["💻 Isolated Code Sandbox (:8090)"]
    B --> I["🗄️ PostgreSQL / SQLite + Alembic + Redis Cache"]

    style A fill:#0D1526,stroke:#38BDF8,color:#FFFFFF
    style B fill:#1E3A8A,stroke:#60A5FA,color:#FFFFFF
    style C fill:#312E81,stroke:#A78BFA,color:#FFFFFF
    style D fill:#164E63,stroke:#22D3EE,color:#FFFFFF
    style E fill:#064E3B,stroke:#34D399,color:#FFFFFF
    style F fill:#065F46,stroke:#6EE7B7,color:#FFFFFF
    style G fill:#4C1D95,stroke:#C4B5FD,color:#FFFFFF
    style H fill:#7C2D12,stroke:#FB923C,color:#FFFFFF
    style I fill:#1E293B,stroke:#94A3B8,color:#FFFFFF
```

### Real-Time Interview Workflow

1. **Preparation:** Candidate uploads a PDF/DOCX resume and optionally analyzes a Job Description; chunks are indexed for retrieval.
2. **Session Minting:** Backend mints an ephemeral WebRTC avatar room/token (**Tavus CVI**, **LiveAvatar**, or **Simli**) without exposing master API keys to the browser.
3. **Live Conversation:** WebSocket `/ws/interview/{id}` orchestrates adaptive AI questions, multi-agent panel turns, and instant **VAD barge-in interruption**.
4. **Live Coding:** Coding tasks execute inside the isolated sandbox service (`infrastructure/sandbox/runner.py`) on port `8090`—never inside the main API server.
5. **Evaluation & Coaching:** Ending the session closes external avatar streams, evaluates the transcript across 5 rubrics, exports PDF scorecards, and updates the **AI Career Coach**.

---

## 🖥️ Application Preview

<div align="center">

### 🏠 Executive Landing Studio (Themes 4, 6 & 10)

<img src="docs/screenshots/01-landing-hero.png" alt="InterviewX AI Landing Hero" width="95%"/>

*Executive Boardroom Navy & Gold / Carbon & Amber / Espresso & Copper studio with live theme switcher, adaptive depth preview, and multilingual UI (`English` / `தமிழ்` / `हिन्दी`).*

<br>

### 🎥 12 Photorealistic Corporate AI Interviewers

<img src="docs/screenshots/02-landing-workspace.png" alt="InterviewX AI 12 Photorealistic Interviewers" width="95%"/>

*Filterable roster of 12 verified photorealistic corporate AI interviewers across Engineering, AI/ML, Cloud Security, Product, and HR—with instant voice greeting audition.*

<br>

### 🪪 Complete Sign-Up Onboarding (Photo, Resume, Education, Projects & Certifications)

<img src="docs/screenshots/07-signup-onboarding.png" alt="InterviewX AI Candidate Onboarding Wizard" width="95%"/>

*3-step candidate registration wizard with profile photo upload, PDF/DOCX resume auto-extraction, education, internships, projects, certifications, and career goals synced directly to the AI interviewer.*

<br>

### 📊 Candidate Command Center

<img src="docs/screenshots/03-candidate-dashboard.png" alt="InterviewX AI Candidate Dashboard" width="95%"/>

*KPI scorecards, live video interviewer launcher, progress graphs, resume completeness, JD skill-gap analysis, and one-click Arena launch.*

<br>

### 💻 Live Interview Room + Telemetry HUD + Monaco Coding Studio

<img src="docs/screenshots/04-interview-room-coding.png" alt="InterviewX AI Live Interview Room and Coding Studio" width="95%"/>

*Real-time interview room with STAR Telemetry HUD, silent Whisper Coach hints, 4-agent Panel tiles, isolated code sandbox (`Python`, `JS`, `Java`, `C++`, `SQL`), and live transcript sidebar.*

<br>

### ⚡ AI Readiness Arena (60s Pressure Drill & STAR Story Bank)

<img src="docs/screenshots/06-ai-arena.png" alt="InterviewX AI Readiness Arena" width="95%"/>

*High-intensity 60-second rapid-fire interview drill with voice dictation, instant Executive Rewrites, and an AI-polished STAR behavioral story bank.*

<br>

### 📈 Performance Analytics & Downloadable PDF Reports

<img src="docs/screenshots/05-analytics.png" alt="InterviewX AI Analytics and PDF Reports" width="95%"/>

*Score breakdowns, recurring weak-topic diagnostics, Replay access, and one-click PDF report downloads.*

</div>

---

## 🧰 Technology Stack

<div align="center">

| Layer | Technologies |
|:---|:---|
| **Frontend** | ![React](https://img.shields.io/badge/React%2018-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) Framer Motion, Zustand, TanStack Query, Monaco Editor |
| **Backend** | ![Python](https://img.shields.io/badge/Python%203.12-3776AB?style=flat-square&logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white) SQLAlchemy 2.0, Alembic, WebSockets, PyMuPDF, python-docx, PyJWT, bcrypt |
| **AI & Voice** | Google GenAI (`gemini-3.5-flash-lite`), OpenAI Chat & Realtime API (with automatic quota failover) |
| **Avatars** | Tavus CVI (Daily WebRTC), HeyGen LiveAvatar, Simli WebRTC |
| **Data & DevOps** | PostgreSQL (SQLite local fallback), Redis, Qdrant Vector DB, Docker & Docker Compose, GitHub Actions |

</div>

---

## 📂 Project Structure

```text
InterviewX-AI-/
├── .github/workflows/
│   └── ci.yml                       # Automated backend & frontend CI pipeline
├── backend/
│   ├── alembic/                     # Versioned schema migrations (0001_initial_schema)
│   ├── app/
│   │   ├── agents/                  # Multi-agent panel orchestrator
│   │   ├── ai/                      # Gemini / OpenAI engine + failover + rubric evaluation
│   │   ├── api/                     # Auth, Interviews, Replay, Coding, Analytics, Coach, Admin, Billing
│   │   ├── core/                    # Config, JWT security, RBAC & rate limiting
│   │   ├── database/                # SQLAlchemy session & initial seeder
│   │   ├── models/                  # ORM entities (Users, Sessions, Resumes, Recordings, etc.)
│   │   ├── resume/                  # PyMuPDF & python-docx parser + JD matcher
│   │   ├── services/                # Tavus/LiveAvatar/Simli broker, Qdrant RAG, Redis cache, retention
│   │   └── websocket/               # Real-time interview room WebSocket state machine
│   ├── tests/                       # Automated pytest suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/              # Navbar, ProtectedRoute, CodingStudioPanel (Monaco)
│   │   ├── i18n/                    # English, Tamil & Hindi UI translations
│   │   ├── pages/                   # Landing, Auth, Dashboard, InterviewRoom, Replay, Analytics, Coach, Admin, Billing, Settings
│   │   ├── services/                # Axios JWT refresh interceptor & WS URL builder
│   │   └── stores/                  # Zustand auth & UI stores
│   ├── Dockerfile
│   └── vercel.json
├── infrastructure/
│   ├── nginx.conf                   # Production reverse proxy
│   └── sandbox/                     # Isolated multi-language code execution microservice
├── docs/screenshots/                # Live application screenshots
├── docker-compose.yml               # Postgres, Redis, Qdrant, Sandbox, Backend & Frontend
├── render.yaml                      # Render cloud deployment blueprint
├── DEPLOYMENT.md                    # Step-by-step cloud deployment guide
├── PROJECT_ARCHITECTURE.md          # Detailed provider & system architecture notes
├── DEVELOPMENT_STATUS.md            # Phase completion & verification log
├── start-interviewx.bat             # Windows one-click launcher
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.12+**
- **Node.js 20+** and **npm**
- **Git**
- *(Optional)* **Docker Desktop** for full containerized stack

### Step 1 — Clone the Repository

```bash
git clone https://github.com/mohamedrizwan4518/InterviewX-AI-.git
cd InterviewX-AI-
```

### Step 2 — Configure Environment Variables

Copy `.env.example` to `.env` and add your keys:

```bash
cp .env.example .env
```

- Set `GEMINI_API_KEY` (and/or `OPENAI_API_KEY`) for dynamic AI questioning, coding review, and evaluation.
- Set `TAVUS_API_KEY` (and/or `LIVEAVATAR_API_KEY`, `SIMLI_API_KEY`) for photorealistic streaming video avatars.
- **Never commit `.env`, API keys, or secrets to GitHub.**

### Step 3 — Run Locally

**Fastest on Windows (One-Click Launcher):**

```bat
start-interviewx.bat
```

**Or start services manually:**

1. **Isolated Code Sandbox (`:8090`):**
   ```powershell
   cd infrastructure\sandbox
   ..\..\backend\.venv\Scripts\python.exe -m uvicorn runner:app --port 8090
   ```
2. **FastAPI Backend (`:8000`):**
   ```powershell
   cd backend
   python -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --reload --port 8000
   ```
3. **React Frontend (`:5173`):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Open **`http://localhost:5173`** in Chrome or Edge.

**Or run with Docker Compose:**

```bash
docker compose up --build
```

---

## 🧪 Testing

```bash
# Backend integration, auth, RAG, billing HMAC & sandbox tests (6/6 passing)
cd backend
.venv\Scripts\python.exe -m pytest -v

# Database migration check
alembic upgrade head

# Frontend TypeScript, Vite production build & Vitest unit tests
cd frontend
npm run build
npm test
```

---

## 🔐 Security & Ethical AI

- **Transparent AI Identity:** Every interviewer is clearly badged **AI-Generated Interviewer**; real human identities are never simulated without authorization.
- **No Unfounded Biometric Claims:** Evaluations score technical accuracy, communication structure, relevance, and problem-solving—never claiming to infer honesty or personality from facial appearance.
- **Zero Frontend Secrets:** All AI, avatar, and payment secrets remain exclusively on the backend; clients receive short-lived ephemeral tokens/stream URLs only.
- **Consent-First Recording:** Media capture via `MediaRecorder` is disabled by default and requires explicit opt-in consent (`403` enforced on backend otherwise), with user deletion and 30-day automatic retention purging.
- **Isolated Code Execution:** Candidate code never executes inside the FastAPI server process; it runs inside the separate `infrastructure/sandbox` service with strict timeouts.

---

## 🗺️ Deployment & Future Roadmap

- **Cloud Deployment Ready:** Includes [DEPLOYMENT.md](./DEPLOYMENT.md), [render.yaml](./render.yaml) (Free Backend + Sandbox + PostgreSQL), and [frontend/vercel.json](./frontend/vercel.json) (Free auto-updating `*.vercel.app` Frontend).
- **Future INR Monetization Ready:** Built in **100% Free Launch Mode** (`BILLING_ENABLED=false`), with Razorpay INR Orders + HMAC-SHA256 verification and Direct UPI UTR endpoints ready in `backend/app/api/billing.py` whenever paid tiers are enabled.

<div align="center">

### 🎥 INTERVIEWX AI

**Face the Interview. Master the Experience. Get Hired.**

<br>

<a href="https://github.com/mohamedrizwan4518/InterviewX-AI-">
<img src="https://img.shields.io/badge/Explore%20Source%20Code-GitHub-181717?style=for-the-badge&logo=github&logoColor=white"/>
</a>

<br><br>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:F59E0B,30:D4AF37,65:1F1F24,100:0B132B&height=120&section=footer" width="100%"/>

</div>
