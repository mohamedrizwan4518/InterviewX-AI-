# Deploying Aurelia Prep for Free (Auto-Updates on Every Git Push)

## 1. Free Backend + PostgreSQL + Isolated Code Sandbox (Render.com)
1. Push this repository to GitHub (`main` branch).
2. In **Render.com**, click **New +** → **Blueprint** and select your repo (`render.yaml` uses the **free** plan for everything).
3. Enter your secret keys when prompted:
   - `GEMINI_API_KEY`
   - `TAVUS_API_KEY`
4. Once `interviewx-backend` finishes building, copy its public HTTPS URL (for example: `https://interviewx-backend.onrender.com`).
5. **Auto-Update:** Whenever you push new commits to GitHub `main`, Render automatically rebuilds and updates the backend.

## 2. Free Frontend on Vercel (`*.vercel.app`)
1. Log in to **Vercel** (`vercel.com`) with GitHub → **Add New...** → **Project** → import `InterviewX-AI-` (`main` branch).
2. Configure **Project Settings**:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend` *(click Edit next to Root Directory and pick `frontend`)*
   - **Build Command:** `npm run build` *(default)*
   - **Output Directory:** `dist` *(default)*
3. Open **Environment Variables** and add:
   - `VITE_API_URL` = `https://interviewx-backend.onrender.com` *(your Render backend URL, no trailing slash)*
   - `VITE_WS_URL` = `wss://interviewx-backend.onrender.com`
4. Click **Deploy**.
5. You will receive a **permanent free link** like `https://aurelia-prep.vercel.app` (`frontend/vercel.json` handles SPA page refreshes automatically, and backend CORS already allows all `*.vercel.app` origins).
6. **Auto-Update:** Every time you push changes from your laptop to GitHub (`git push`), **Vercel automatically rebuilds and updates your `.vercel.app` website within ~45 seconds!**

*(Optional alternatives: Cloudflare Pages `*.pages.dev` via `frontend/public/_redirects`, or `docker compose up --build -d` on any VPS.)*
