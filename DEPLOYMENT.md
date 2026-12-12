# Deploying InterviewX AI to the Cloud

## 1. Backend + PostgreSQL + Isolated Code Sandbox (Render / Docker)
1. Push this repository to GitHub.
2. In **Render.com**, create a new **Blueprint** pointing to your repo (uses [render.yaml](./render.yaml)).
3. Add your secrets (`GEMINI_API_KEY`, `TAVUS_API_KEY`, and optionally `OPENAI_API_KEY`) in the Render Environment tab.
4. Set `CODE_SANDBOX_URL` on `interviewx-backend` to the internal/public URL of `interviewx-code-sandbox`.
5. Run database migrations:
   ```bash
   cd backend && alembic upgrade head
   ```

## 2. Frontend (Vercel)
1. Import the `frontend/` directory in **Vercel**.
2. Set Environment Variables:
   - `VITE_API_URL=https://<your-render-backend>.onrender.com`
   - `VITE_WS_URL=wss://<your-render-backend>.onrender.com`
3. Deploy! (`frontend/vercel.json` handles SPA routing automatically.)

## 3. Full Docker Stack (VPS / AWS / GCP)
```bash
cp .env.example .env
# Fill in SECRET_KEY, GEMINI_API_KEY, TAVUS_API_KEY
docker compose up --build -d
```
Includes PostgreSQL, Redis, Qdrant Vector DB, Isolated Code Sandbox, FastAPI Backend, and Nginx Frontend.
