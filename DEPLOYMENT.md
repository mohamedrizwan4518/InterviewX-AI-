# Deploying InterviewX AI for Free (Auto-Updates on Every Git Push)

## 1. Free Backend + PostgreSQL + Isolated Code Sandbox (Render.com)
1. Push this repository to GitHub (`main` branch).
2. In **Render.com**, click **New +** → **Blueprint** and select your repo (`render.yaml` uses the **free** plan for everything).
3. Enter your secret keys when prompted:
   - `GEMINI_API_KEY`
   - `TAVUS_API_KEY`
4. Once `interviewx-backend` finishes building, copy its public HTTPS URL (for example: `https://interviewx-backend.onrender.com`).
5. **Auto-Update:** Whenever you push new commits to GitHub `main`, Render automatically rebuilds and updates the backend.

## 2. Free Frontend on Cloudflare Pages (`*.pages.dev`)
1. Log in to **Cloudflare Dashboard** (`dash.cloudflare.com`) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select your GitHub repo `InterviewX-AI-` (`main` branch).
3. Enter these exact **Build Settings**:
   - **Framework preset:** `Vite` (or `None`)
   - **Root directory:** `frontend`
   - **Build command:** `npm install && npm run build`
   - **Build output directory:** `dist`
4. Open **Environment variables** and add:
   - `VITE_API_URL` = `https://interviewx-backend.onrender.com` *(your Render backend URL, no trailing slash)*
   - `VITE_WS_URL` = `wss://interviewx-backend.onrender.com`
5. Click **Save and Deploy**.
6. You will receive a **permanent free link** like `https://interviewx-ai.pages.dev` (`frontend/public/_redirects` handles SPA page refreshes automatically).
7. **Auto-Update:** Every time you push changes from your laptop to GitHub (`git push`), **Cloudflare Pages automatically rebuilds and updates your `.pages.dev` website within ~1 minute!**

*(Alternative: Vercel is also supported via `frontend/vercel.json`, or run `docker compose up --build -d` on any VPS.)*
