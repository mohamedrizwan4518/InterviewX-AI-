# InterviewX AI — System Architecture & Provider Evaluation

> **"Face the Interview. Master the Experience. Get Hired."**

## 1. Architectural Overview

InterviewX AI uses a modular monorepo architecture separating the **React + TypeScript** client, the **FastAPI** orchestration & WebSocket backend, an **isolated sandboxed code-execution runner**, **PostgreSQL** for relational state, **Redis** for low-latency session memory/rate limiting, and **Qdrant** for semantic resume/job-description vector retrieval.

```
+-----------------------------------------------------------------------------------+
|                            CLIENT (React 19 + Vite + TS)                          |
|  Landing Page | Auth | Candidate Dashboard | Video Interview Room (WebRTC + WS)   |
+---------------------------------------+-------------------------------------------+
                                        | HTTPS REST + WSS + WebRTC Media
                                        v
+-----------------------------------------------------------------------------------+
|                        API GATEWAY & BACKEND (FastAPI)                            |
|  Auth/JWT | Resume Engine | JD & Company Engine | Interview Orchestrator          |
|  AI Adapter (OpenAI Realtime / Gemini Live / Chat) | Avatar Broker | Eval Engine  |
+---------+--------------------+--------------------+---------------------+---------+
          |                    |                    |                     |
          v                    v                    v                     v
+-----------------+  +------------------+  +------------------+  +------------------+
|   PostgreSQL    |  |      Redis       |  |      Qdrant      |  | Code SandboxSvc  |
|  (SQLAlchemy)   |  | (Session/Cache)  |  | (RAG Embeddings) |  | (Isolated Exec)  |
+-----------------+  +------------------+  +------------------+  +------------------+
                                                    |
                         +--------------------------+--------------------------+
                         v                          v                          v
               +-------------------+      +-------------------+      +-------------------+
               |    Tavus CVI      |      | HeyGen LiveAvatar |      |       Simli       |
               | (Daily WebRTC)    |      | (LiveKit/WebRTC)  |      | (WebRTC Lip-Sync) |
               +-------------------+      +-------------------+      +-------------------+
```

---

## 2. Photorealistic Avatar & Real-Time Voice Provider Analysis

Verified against current official API documentation (no invented endpoints; no static images or cartoon avatars):

### 2.1 Photorealistic Streaming Avatar Providers

| Provider | Protocol & Transport | Capabilities | Verified Endpoints | Pricing & Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **Tavus CVI** (Conversational Video Interface) | WebRTC via Daily (`conversation_url`) | Full conversational human replica (`Phoenix` face rendering, built-in perception, turn-taking, STT/LLM/TTS or custom context) | `POST https://tavusapi.com/v2/conversations` (`x-api-key`)<br>`DELETE https://tavusapi.com/v2/conversations/{id}` | Free: ~20–25 min (1 stream); Starter: ~$22–$59/mo (60–100 min); Growth: ~$397/mo (~500–1300 min). Requires `replica_id` & `persona_id`. |
| **HeyGen LiveAvatar** | WebRTC (with LiveKit support in `LITE` mode) | `FULL` mode (managed STT/LLM/TTS + video) or `LITE` mode (avatar-only rendering synced to custom voice agent) | `POST https://api.liveavatar.com/v1/sessions/token` (`X-API-KEY`)<br>`GET https://api.liveavatar.com/v1/avatars` | Credit-based: 1 credit/min (`LITE`), 2 credits/min (`FULL`). Free: 10 credits; Essential: $99/mo (1,100 credits); Business: $475/mo (6,000 credits). |
| **Simli** | WebRTC (`api.simli.ai`) | Ultra-low latency (~150ms) speech-to-video lip sync from PCM audio; works with OpenAI Realtime / Gemini Live | `POST https://api.simli.ai/compose/token` (`x-simli-api-key`) | Free: 50 min/mo (1 stream); Hobby: $10/mo (1,000 min); Pro: $49/mo (5,500 min); Scale: $249/mo. Requires separate STT/LLM/TTS pipeline. |

**Architecture Decision:**
InterviewX AI implements a **unified Avatar Broker** (`backend/app/services/avatar_provider.py`) supporting **Tavus CVI**, **HeyGen LiveAvatar**, and **Simli**. Master API keys remain strictly on the backend; the backend mints ephemeral session tokens/room URLs and returns them to the authenticated client. If no avatar provider credentials are configured, the backend reports `configured: false` honestly and the UI displays an explicit configuration guide—never substituting cartoons, static portraits, or prerecorded loops.

### 2.2 Real-Time Voice & Conversational AI Providers

| Provider | Protocol | Capabilities | Verified Endpoints / SDK | Pricing & Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **OpenAI Realtime API** | WebRTC (Browser) & WebSocket (Server) | Native speech-to-speech (`gpt-realtime`), server/semantic VAD, barge-in interruption handling, tool calling, live transcripts | `POST https://api.openai.com/v1/realtime/client_secrets` (mints `ek_...` ephemeral key) | Token-billed (~$32/1M audio input, ~$64/1M audio output; mini ~$10/$20 per 1M). Roughly $0.02–$0.11+/min depending on model & context. |
| **Google Gemini / Gemini Live** | Bidirectional WebSockets (`client.aio.live.connect`) & REST (`generate_content`) | Low-latency audio/multimodal streaming, tool calling, structured JSON output for resume parsing & rubric scoring | Official `google-genai` Python SDK (`gemini-3.5-flash-lite`) | Per-token pricing; Live API requires persistent async WebSocket proxy or ephemeral token setup. |

---

## 3. Core Subsystems

1. **Authentication & Security (`backend/app/api/auth.py`, `core/security.py`)**:
   - PBKDF2/Argon2/bcrypt password hashing via `passlib`/`bcrypt`, JWT access + refresh tokens, email verification & password reset token workflows, role-based access (`candidate`, `admin`), input validation, and rate limiting.
2. **Database Layer (`backend/app/models/`, `database/session.py`)**:
   - SQLAlchemy 2.0 ORM supporting PostgreSQL (`postgresql+psycopg://`) in Docker/cloud and SQLite (`sqlite:///`) seamlessly in local development without Docker.
3. **Real-Time Interview Room (`backend/app/websocket/interview_ws.py` + `frontend/src/pages/InterviewRoomPage.tsx`)**:
   - WebSocket control plane tracking conversational state (`idle`, `listening`, `thinking`, `speaking`, `interrupted`, `reconnecting`), dynamic LLM follow-up questions with session memory, live transcripts, barge-in interruption commands, and WebRTC media/avatar stream coordination.
4. **Resume & Job Description Intelligence (`backend/app/resume/`)**:
   - Real PDF (`PyMuPDF`) and DOCX (`python-docx`) text extraction, structured entity extraction, skill gap analysis, and tailored question generation.
5. **Isolated Coding Studio (Phase 9)**:
   - Dedicated containerized/sandboxed execution service (`infrastructure/sandbox/`) isolated from the main FastAPI process.

---

## 4. Security & Ethical Commitments

- API keys (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `TAVUS_API_KEY`, `LIVEAVATAR_API_KEY`, `SIMLI_API_KEY`) are never exposed to frontend bundles.
- All AI interviewers are visibly labeled **AI-Generated Interviewer**.
- No real person's likeness is simulated without authorization; stock/licensed provider avatars only.
- Recording requires explicit candidate opt-in consent before media capture begins.
- No unverified claims of measuring "honesty" or "personality" from facial appearance.
