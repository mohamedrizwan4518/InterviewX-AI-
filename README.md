# InterviewX AI

> **"Face the Interview. Master the Experience. Get Hired."**

**InterviewX AI** is a production-oriented, real-time AI corporate interview platform featuring a Microsoft Teams / Google Meet style video interface, photorealistic streaming AI interviewers, adaptive conversational memory, resume intelligence, and structured performance evaluation.

---

## Core Architecture

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Zustand, React Router, TanStack Query, Lucide React
- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0, WebSockets, PyMuPDF, python-docx
- **Data Stores:** PostgreSQL (SQLite fallback for local development), Redis, Qdrant Vector DB
- **Photorealistic Avatars:** Tavus CVI (WebRTC via Daily), HeyGen LiveAvatar (WebRTC/LiveKit), Simli (WebRTC)
- **Conversational AI & Voice:** OpenAI Realtime API (WebRTC ephemeral tokens), OpenAI Chat API, Google Gemini / Gemini Live (`google-genai`)

See [PROJECT_ARCHITECTURE.md](./PROJECT_ARCHITECTURE.md) and [DEVELOPMENT_STATUS.md](./DEVELOPMENT_STATUS.md) for full details.

---

## Quick Start (Local Development)

### 1. Configure Environment
```bash
cp .env.example .env
# Add your OPENAI_API_KEY / GEMINI_API_KEY and optional TAVUS_API_KEY / LIVEAVATAR_API_KEY / SIMLI_API_KEY
```

### 2. Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend (Vite + React)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Docker Compose Deployment
```bash
docker compose up --build
```
Services included: `postgres`, `redis`, `qdrant`, `backend`, `frontend`.
