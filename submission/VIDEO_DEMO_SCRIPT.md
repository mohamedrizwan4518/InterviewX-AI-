# Aurelia Prep — 4-Minute Video Presentation Script
*(Covers Conceptual Idea + Live Product Demo + Technical Implementation for Internship Selection)*

---

## Recording Tips (Takes 5 Minutes Total)
- **Before recording:** Open **2 browser tabs** side by side:
  1. **Tab 1:** `submission/presentation_slides.html` *(press `F11` for clean full-screen slides; use Left/Right arrow keys to switch slides)*
  2. **Tab 2:** **https://aurelia-prep.vercel.app** *(already logged into your Candidate Dashboard so there is zero waiting! Also wake Render once 30 seconds before recording by refreshing Tab 2.)*
- **Screen Recorder:** Use **Loom**, **OBS Studio**, or built-in Windows **Xbox Game Bar (`Win + Alt + R`)** / **Clipchamp** with microphone enabled.

---

## PART 1: Concept & Problem Statement *(0:00 – 1:05)*
**[Show Slide 1 → Slide 2]**

> "Hello everyone, my name is [Your Name], and today I'm presenting **Aurelia Prep** — a production-oriented, real-time corporate AI interview simulation platform built under our project tagline: *'Face the Interview. Master the Experience. Get Hired.'*
>
> Let's start with the problem we observed. When engineering and management students prepare for corporate placements, traditional mock tools fall short in two major ways: either they give static question lists, or they provide basic text chatbots. Neither prepares a candidate for the real-world pressure of speaking on video, getting interrupted with follow-up questions, defending their own resume projects, or writing code live while explaining time complexity.
>
> **[Advance to Slide 3]**  
> **Aurelia Prep** solves this by placing the candidate inside a realistic **Microsoft Teams and Google Meet style video room** led by **12 photorealistic AI-generated corporate interviewers**. Every interviewer is transparently disclosed as AI-generated, speaks with a distinct gender- and accent-matched voice, adapts difficulty based on your answers, and integrates your resume, target job description, live coding, and system design whiteboarding in one unified platform."

---

## PART 2: Live Platform Demo Walkthrough *(1:05 – 2:45)*
**[Switch to Tab 2: https://aurelia-prep.vercel.app]**

1. **Landing Page & Scroll Cinema *(15 sec)*:**
   - Scroll slowly through the **Hero** and **Scroll Cinema Showcase** showing live interactive resume matching, host voice audition, and live code check.
   > "Notice this isn't a static brochure page—even on the landing page, visitors can audition interviewer voices, test resume-to-question extraction, and run sample test cases."

2. **Spatial Candidate Dashboard *(25 sec)*:**
   - Switch to `/dashboard` and toggle between the **01 Hologram**, **05 Emerald**, and **06 Cyber Telemetry** views briefly.
   > "Inside the Candidate Dashboard, candidates see their animated Readiness Ring, Dual-Wave Interview Progress Trajectory, and a 6-axis Hexagonal Skill Radar computed from technical, communication, and resume completeness signals. On the right, they can upload a PDF or DOCX resume, analyze any Job Description for missing skills, or launch any of our 12 male and female corporate interviewers."

3. **Live Video Interview Room & Innovations *(45 sec)*:**
   - Open an interview room (or click **Enter Room** on a queued session). Point to the **AI-Generated Video Stage**, turn on the **Mic** (or send a short spoken/typed answer), point out the **Speech Clarity HUD**, and toggle **Coding Studio** + **Whiteboard**.
   > "Inside the interview room, the candidate can speak naturally—our Speech Clarity HUD tracks WPM speaking pace, counts filler words, and lights up STAR storytelling signals in real time. For technical rounds, candidates can open the Monaco Coding Studio supporting Python, JavaScript, Java, C++, and SQL, or switch to the interactive System Design Whiteboard to drag-and-drop distributed components like Redis, Kafka, and PostgreSQL and run an instant AI Staff Architect review for Single Points of Failure."

4. **Post-Interview Scorecard & Answer Rewriter *(15 sec)*:**
   - Briefly show a completed session's **Scorecard / Analytics** or **Share Card PNG / PDF Report** button.
   > "Once finished, candidates get a 5-category rubric breakdown, a **1-Click AI Staff Answer Rewriter** comparing their spoken answer against an executive-level version, a downloadable PDF report, and a shareable PNG Readiness Card."

---

## PART 3: Technical Implementation & Architecture *(2:45 – 4:00)*
**[Switch back to Tab 1: Slide 4 → Slide 5 → Slide 6 → Slide 7 → Slide 8]**

> "Now let's walk through the technical architecture powering Aurelia Prep.
>
> **[Slide 4 — System Architecture]**  
> The frontend is built with **React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Zustand, and TanStack Query**, deployed on **Vercel**. It communicates with a modular **FastAPI** backend deployed via Docker on **Render** alongside **PostgreSQL 18**, using both REST endpoints and full-duplex **WebSockets** for low-latency turn-taking and barge-in interruption.
>
> **[Slide 5 — AI, Avatars & RAG Pipeline]**  
> On the AI tier, a dual-provider broker connects to **Google Gemini (`google-genai`)** and **OpenAI** with automatic failover. Uploaded PDF and DOCX resumes are parsed via **PyMuPDF** and **`python-docx`** and indexed for **Qdrant RAG** retrieval so interviewers cross-question candidates on their actual projects without blocking live calls. For photorealistic avatars, the backend dynamically provisions role-specific **Tavus CVI** personas cached via Redis, while keeping all API keys strictly server-side.
>
> **[Slide 6 — Security & Isolated Code Sandbox]**  
> Security and ethical AI were core priorities: passwords use **bcrypt** with JWT access/refresh rotation, session recording requires explicit opt-in consent enforced with HTTP `403` and 30-day retention auto-purging, and candidate code **never** executes inside the FastAPI server—it runs inside an isolated **Code Sandbox microservice (`:8090`)** supporting 5 languages.
>
> **[Slide 7 & 8 — Testing & Closing]**  
> All critical workflows are covered by **12 backend `pytest` integration tests** and **6 frontend `Vitest` unit tests**, verified alongside live **Vercel + Render PostgreSQL** cloud deployment. Thank you for watching—the live app and technical documentation are linked in my submission!"
