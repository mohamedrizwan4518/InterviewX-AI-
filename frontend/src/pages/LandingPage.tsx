import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  Code2,
  FileSearch,
  Globe,
  Mic,
  ShieldCheck,
  Terminal,
  Users,
  Video,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { TRANSLATIONS } from "../i18n/translations";
import { useUiStore } from "../stores/uiStore";

const HERO_SCENARIOS = [
  {
    id: "resume",
    label: "Resume Probe",
    interviewer: "Priya Nair (AI)",
    role: "Staff Technical Engineer",
    state: "Speaking • Lip-Sync",
    candidateLine:
      "I built an AI semantic firewall using TF-IDF similarity to inspect incoming prompts.",
    aiFollowUp:
      "Why did you choose TF-IDF over transformer sentence embeddings, and what latency budget did you target under load?",
    memoryTag: "Resume Project • Semantic Firewall",
  },
  {
    id: "system",
    label: "System Design",
    interviewer: "Arjun Mehta (AI)",
    role: "Engineering Manager",
    state: "Listening • VAD Ready",
    candidateLine:
      "We partitioned the WebSocket gateway by session ID and buffered audio frames in Redis.",
    aiFollowUp:
      "If a regional Redis shard fails mid-interview, how do you preserve conversational memory without dropping the WebRTC stream?",
    memoryTag: "Architecture • High Availability",
  },
  {
    id: "behavioral",
    label: "HR Behavioral",
    interviewer: "Marcus Vance (AI)",
    role: "Principal HR Manager",
    state: "Evaluating • STAR",
    candidateLine:
      "Our release slipped by two days when an API contract changed, so I aligned QA and backend.",
    aiFollowUp:
      "Walk me through the exact trade-off you negotiated with stakeholders and how you measured recovery afterward.",
    memoryTag: "Leadership • Conflict Resolution",
  },
];

const INTERVIEW_TYPES = [
  "HR Interview",
  "Technical Interview",
  "Managerial Interview",
  "Resume-Based",
  "Project-Based",
  "Company-Specific",
  "Live Coding",
  "System Design",
  "Stress Simulation",
  "Panel Interview",
  "Group Discussion",
  "Case Study",
  "Final HR",
  "Full Recruitment Loop",
];

const COMPANIES = [
  "Google",
  "Microsoft",
  "Amazon",
  "IBM",
  "JPMorgan Chase",
  "Accenture",
  "Deloitte",
  "Capgemini",
  "Infosys",
  "TCS",
  "Wipro",
  "Cognizant",
  "HCLTech",
  "GlobalLogic",
];

const AI_INTERVIEWERS = [
  {
    initials: "MV",
    name: "Marcus Vance (AI)",
    role: "Principal HR Manager",
    gender: "Male Presentation",
    accent: "North American",
    style: "Structured STAR",
    focus: "Communication clarity, career goals, salary alignment, and conflict resolution.",
  },
  {
    initials: "DC",
    name: "David Chen (AI)",
    role: "Senior Technical Engineer",
    gender: "Male Presentation",
    accent: "North American",
    style: "Deep Complexity",
    focus: "Algorithms, distributed systems, SQL indexing, and live coding review.",
  },
  {
    initials: "AM",
    name: "Arjun Mehta (AI)",
    role: "Engineering Manager",
    gender: "Male Presentation",
    accent: "Indian English",
    style: "Pressure Testing",
    focus: "Architecture trade-offs, production failures, and execution ownership.",
  },
  {
    initials: "ER",
    name: "Elena Rostova (AI)",
    role: "Senior HR Partner",
    gender: "Female Presentation",
    accent: "North American",
    style: "Conversational",
    focus: "Teamwork dynamics, adaptability, motivation, and executive presence.",
  },
  {
    initials: "PN",
    name: "Priya Nair (AI)",
    role: "Staff Technical Engineer",
    gender: "Female Presentation",
    accent: "Neutral International",
    style: "Applied AI & Stack",
    focus: "Python backends, ML pipelines, API resilience, and resume deep-dives.",
  },
  {
    initials: "CB",
    name: "Claire Bennett (AI)",
    role: "Director / Hiring Manager",
    gender: "Female Presentation",
    accent: "British English",
    style: "Final Bar & Case",
    focus: "Product judgment, ambiguity handling, and final role suitability.",
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      "The adaptive cross-questioning caught a shallow explanation in my caching layer and pressed me on consistency trade-offs—almost identical to my final onsite.",
    name: "Sample Candidate A",
    context: "Sample Demonstration Feedback • Backend Systems Track",
  },
  {
    quote:
      "Practicing inside a real Teams-style video interface with natural voice interruptions removed the awkwardness of remote technical screens.",
    name: "Sample Candidate B",
    context: "Sample Demonstration Feedback • Applied AI Track",
  },
  {
    quote:
      "Comparing my PDF resume against a target job description surfaced three missing competencies before I applied, and the rubric broke down where my answers lacked metrics.",
    name: "Sample Candidate C",
    context: "Sample Demonstration Feedback • Engineering Lead Track",
  },
];

const FAQS = [
  {
    q: "Are the interviewers real humans or prerecorded video loops?",
    a: "Neither. Every interviewer is clearly identified as AI-generated and powered by real-time conversational reasoning paired with live photorealistic WebRTC streaming providers (Tavus CVI, HeyGen LiveAvatar, or Simli). Every follow-up is generated dynamically from your spoken answers and resume.",
  },
  {
    q: "Can I interrupt the AI interviewer mid-sentence like a real call?",
    a: "Yes. InterviewX includes client-side Voice Activity Detection (VAD) and explicit barge-in handling over WebSockets so the interviewer stops speaking and yields the floor when you begin talking.",
  },
  {
    q: "How are resumes and optional session recordings protected?",
    a: "Recording is strictly off by default and requires explicit opt-in consent. API keys remain exclusively on the backend, and you can permanently delete uploaded resumes or recordings at any time.",
  },
  {
    q: "Are company templates official or leaked interview questions?",
    a: "No. Company templates (Google, Microsoft, Amazon, IBM, JPMorgan Chase, etc.) are practice simulations structured around publicly known competencies and role requirements—never confidential or endorsed questions.",
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroTab, setHeroTab] = useState(0);
  const [intelTab, setIntelTab] = useState<"probe" | "match">("probe");
  const language = useUiStore((s) => s.language);
  const t = TRANSLATIONS[language];
  const scenario = HERO_SCENARIOS[heroTab];

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100">
      <Navbar />

      {/* 1. Asymmetric Editorial Hero */}
      <section className="relative border-b border-white/[0.07] bg-grid-subtle">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 border-l-2 border-blue-500 pl-3 text-xs font-mono uppercase tracking-widest text-slate-400">
                Corporate Interview Simulation Studio
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-[54px] leading-[1.06]">
                {t.heroTitlePrefix}{" "}
                <span className="text-blue-400">{t.heroTitleHighlight}</span>
              </h1>

              <p className="max-w-xl text-base sm:text-[17px] text-slate-300 leading-relaxed">
                {t.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#060911] hover:bg-slate-200 transition-colors"
                >
                  {t.ctaStart}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.03] px-5 py-3 text-sm font-medium text-slate-200 hover:bg-white/[0.07] transition-colors"
                >
                  {t.ctaExplore}
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/[0.08] pt-6 font-mono">
                {[
                  ["14", "Interview Modes"],
                  ["6", "AI Interviewers"],
                  ["5", "Coding Languages"],
                  ["₹0", "Open Launch"],
                ].map(([num, label]) => (
                  <div key={label}>
                    <div className="text-xl font-bold text-white">{num}</div>
                    <div className="text-[11px] text-slate-400">{label}</div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right: Interactive Studio Preview Console */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="studio-surface rounded-xl overflow-hidden shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#070B14] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                    <span className="ml-2 font-mono text-[11px] text-slate-400">
                      session/live-preview
                    </span>
                  </div>
                  <div className="flex items-center gap-1 rounded-md bg-white/[0.04] p-0.5 text-[11px]">
                    {HERO_SCENARIOS.map((item, idx) => (
                      <button
                        key={item.id}
                        onClick={() => setHeroTab(idx)}
                        className={`rounded px-2.5 py-1 font-medium transition-colors ${
                          heroTab === idx
                            ? "bg-white text-[#060911]"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-white">{scenario.interviewer}</div>
                      <div className="text-xs text-slate-400">{scenario.role} • AI-Generated</div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {scenario.state}
                    </span>
                  </div>

                  <div className="space-y-3 border-y border-white/[0.07] py-4 text-xs">
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3.5">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        Candidate Spoken Input
                      </span>
                      <p className="mt-1.5 text-slate-200 leading-relaxed">
                        &ldquo;{scenario.candidateLine}&rdquo;
                      </p>
                    </div>
                    <div className="rounded-lg border border-blue-500/30 bg-blue-500/[0.07] p-3.5">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-blue-300">
                        Adaptive AI Cross-Question
                      </span>
                      <p className="mt-1.5 text-white leading-relaxed">
                        &ldquo;{scenario.aiFollowUp}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span>{scenario.memoryTag}</span>
                    <span className="text-slate-300">VAD Barge-In Active</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Realistic Meeting Workspace */}
      <section className="py-20 border-b border-white/[0.06] bg-[#080C16]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-blue-400">
                Meeting Environment
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">
                Engineered Like Teams &amp; Meet—Built for Assessment
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 font-mono text-xs text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Tavus CVI • LiveAvatar • Simli WebRTC
            </span>
          </div>

          <div className="studio-surface rounded-xl overflow-hidden shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] bg-[#070A12] px-5 py-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="font-semibold text-white">
                  Senior Backend &amp; AI Systems Interview — Round 1
                </span>
                <span className="rounded border border-white/10 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                  Adaptive Intermediate
                </span>
              </div>
              <div className="flex items-center gap-4 font-mono text-slate-400">
                <span>18:42 / 30:00</span>
                <span className="text-emerald-400">WebRTC Connected • 24ms</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-8 bg-[#05080F] p-6 min-h-[320px] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-200">
                    <Video className="h-3.5 w-3.5 text-blue-400" />
                    AI-Generated Interviewer • Priya Nair (AI)
                  </span>
                  <span className="font-mono text-[11px] text-emerald-400">
                    LIP-SYNC STREAM ACTIVE
                  </span>
                </div>

                <div className="my-8 mx-auto max-w-xl border-l-2 border-blue-500 pl-5 py-1">
                  <p className="text-sm sm:text-base font-medium text-slate-100 leading-relaxed">
                    &ldquo;You mentioned building an AI semantic firewall using TF-IDF similarity.
                    Why did you select TF-IDF over transformer sentence embeddings, and how does it
                    handle paraphrased prompt injection?&rdquo;
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-slate-400">
                    Photorealistic human WebRTC stream renders inside this stage when connected.
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <Mic className="h-3.5 w-3.5 text-blue-400" />
                    <span>VAD Barge-In Ready: speak anytime to interrupt</span>
                  </div>
                  <div className="rounded border border-white/10 bg-[#0A0F1C] px-3 py-1.5 font-mono text-[11px] text-slate-300">
                    Candidate PiP Tile
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/[0.07] bg-[#090D18] p-5 flex flex-col justify-between">
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    Live Transcript Stream
                  </h3>
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                      <p className="font-semibold text-blue-300">Priya Nair (AI)</p>
                      <p className="mt-1 text-slate-300">
                        Welcome! I&apos;m Priya, an AI-generated staff engineer. Let&apos;s inspect
                        the AI firewall project on your resume.
                      </p>
                    </div>
                    <div className="rounded-lg border border-white/[0.06] bg-white/[0.03] p-3">
                      <p className="font-semibold text-emerald-300">Candidate</p>
                      <p className="mt-1 text-slate-200">
                        I built a low-latency inspection layer using TF-IDF cosine similarity to
                        flag known prompt attacks.
                      </p>
                    </div>
                    <div className="rounded-lg border border-blue-500/30 bg-blue-500/[0.06] p-3">
                      <p className="font-semibold text-blue-300">Priya Nair (AI) • Follow-Up</p>
                      <p className="mt-1 text-slate-200">
                        Why TF-IDF over transformer embeddings, and what latency budget did you set?
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between font-mono text-[11px] text-slate-400">
                  <span>Session Memory: 4 facts</span>
                  <span>Difficulty: Adaptive ↑</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Architectural Workflow Strip */}
      <section id="how-it-works" className="py-16 border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            {[
              {
                step: "01",
                title: "Ingest Resume & JD",
                desc: "Extract skills, projects, and experience from PDF/DOCX via PyMuPDF & Qdrant RAG.",
              },
              {
                step: "02",
                title: "Configure Studio",
                desc: "Select mode, company template, difficulty, language, and AI-generated interviewer.",
              },
              {
                step: "03",
                title: "Live WebRTC Round",
                desc: "Converse naturally with barge-in interruption and solve problems in Monaco Studio.",
              },
              {
                step: "04",
                title: "Scorecard & Coach",
                desc: "Download transparent PDF rubric reports and generate your daily Career Coach roadmap.",
              },
            ].map((item) => (
              <div key={item.step} className="border-t border-white/[0.1] pt-5">
                <span className="font-mono text-xs text-blue-400">{item.step}</span>
                <h3 className="mt-2 font-display text-base font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Asymmetric Bento Capabilities */}
      <section id="features" className="py-20 border-b border-white/[0.06] bg-[#080C16]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-blue-400">
              Platform Architecture
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white">
              Built as a Real Assessment System, Not a Toy Wrapper
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Bento 1: Wide */}
            <div className="lg:col-span-7 studio-surface rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Video className="h-5 w-5 text-blue-400" />
                  <span className="font-mono text-[11px] text-slate-400">WEBRTC STREAMING</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Photorealistic Streaming Human Avatars
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Unified backend broker supporting Tavus CVI, HeyGen LiveAvatar, and Simli with
                  ephemeral token minting—never exposing API secrets or substituting static portraits
                  or cartoon characters.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 font-mono text-[11px] text-slate-300">
                {["Idle", "Speaking", "Listening", "Thinking", "Interrupted", "Reconnecting"].map(
                  (st) => (
                    <span
                      key={st}
                      className="rounded border border-white/[0.08] bg-white/[0.03] px-2.5 py-1"
                    >
                      {st}
                    </span>
                  )
                )}
              </div>
            </div>

            {/* Bento 2: Narrow */}
            <div className="lg:col-span-5 studio-surface rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Globe className="h-5 w-5 text-emerald-400" />
                  <span className="font-mono text-[11px] text-slate-400">VAD + I18N</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Natural Barge-In &amp; Multilingual Support
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Web Audio voice activity detection interrupts the AI speaker mid-turn when you
                  start talking. Switch interface and interview flow across English, Tamil, and
                  Hindi.
                </p>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-2 text-center font-mono text-xs">
                {["English", "தமிழ்", "हिन्दी"].map((lang) => (
                  <div
                    key={lang}
                    className="rounded border border-white/[0.08] bg-white/[0.02] py-2 text-slate-200"
                  >
                    {lang}
                  </div>
                ))}
              </div>
            </div>

            {/* Bento 3: Narrow */}
            <div className="lg:col-span-5 studio-surface rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Users className="h-5 w-5 text-blue-400" />
                  <span className="font-mono text-[11px] text-slate-400">MULTI-AGENT</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Coordinated 4-Agent Corporate Panel
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  HR Manager, Technical Lead, Senior Engineer, and Hiring Manager share session
                  memory so each panelist probes a distinct angle without repeating questions.
                </p>
              </div>
              <div className="mt-6 space-y-1.5 text-xs text-slate-300">
                {[
                  "HR Manager — Communication & STAR",
                  "Technical Lead — Core Stack & SQL",
                  "Senior Engineer — Architecture & Scale",
                  "Hiring Manager — Ownership & Role Fit",
                ].map((r) => (
                  <div
                    key={r}
                    className="flex items-center gap-2 rounded border border-white/[0.06] bg-white/[0.02] px-3 py-1.5"
                  >
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bento 4: Wide */}
            <div className="lg:col-span-7 studio-surface rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Code2 className="h-5 w-5 text-amber-400" />
                  <span className="font-mono text-[11px] text-slate-400">ISOLATED SANDBOX</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Monaco Live Coding Studio &amp; Complexity Review
                </h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Write and test Python, JavaScript, Java, C++, and SQL inside the interview room.
                  Candidate code executes inside a separate isolated sandbox service—never inside
                  the main API process.
                </p>
              </div>
              <div className="mt-5 rounded-lg border border-white/[0.08] bg-[#050810] p-3.5 font-mono text-[11px] text-slate-300">
                <div className="flex items-center justify-between text-slate-500 mb-2">
                  <span className="flex items-center gap-1.5">
                    <Terminal className="h-3.5 w-3.5" />
                    sandbox-runner :8090
                  </span>
                  <span className="text-emerald-400">2/2 test cases passed • 14ms</span>
                </div>
                <pre className="overflow-x-auto text-slate-200">
{`def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i`}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. 14 Modes & Company Templates */}
      <section className="py-16 border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-blue-400">
                14 Modes • 14 Company Templates
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
                Configured to Mirror Your Exact Interview Loop
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              Templates are built from publicly known role competencies—never claiming official
              endorsement or leaked questions.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {INTERVIEW_TYPES.map((mode) => (
              <span
                key={mode}
                className="rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-xs font-medium text-slate-200"
              >
                {mode}
              </span>
            ))}
          </div>

          <div className="border-t border-white/[0.07] pt-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500 mb-3">
              Selectable Company Preparation Templates
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-300">
              {COMPANIES.map((c) => (
                <span key={c} className="hover:text-white transition-colors">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Resume Intelligence Interactive Explorer */}
      <section className="py-20 border-b border-white/[0.06] bg-[#080C16]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest text-blue-400">
                Resume Intelligence Engine
              </p>
              <h2 className="font-display text-3xl font-bold text-white">
                Grounded in Your Actual Resume &amp; Target Role
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Upload PDF or DOCX resumes to compute completeness, index projects into Qdrant
                vector retrieval, compare missing competencies against a Job Description, and trigger
                deep follow-up cross-questioning.
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setIntelTab("probe")}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    intelTab === "probe"
                      ? "bg-white text-[#060911]"
                      : "border border-white/10 text-slate-300 hover:text-white"
                  }`}
                >
                  Cross-Questioning Trace
                </button>
                <button
                  onClick={() => setIntelTab("match")}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    intelTab === "match"
                      ? "bg-white text-[#060911]"
                      : "border border-white/10 text-slate-300 hover:text-white"
                  }`}
                >
                  JD Skill Gap Match
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 studio-surface rounded-xl p-6">
              {intelTab === "probe" ? (
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-3 font-mono text-[11px] text-slate-400">
                    <span>ADAPTIVE CROSS-QUESTIONING TRACE</span>
                    <span className="text-emerald-400">CONTEXT GROUNDED</span>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                    <span className="font-mono text-[10px] text-slate-400">CANDIDATE</span>
                    <p className="mt-1 text-slate-200">&ldquo;I developed an AI-powered firewall.&rdquo;</p>
                  </div>
                  <div className="rounded-lg border border-blue-500/30 bg-blue-500/[0.06] p-3">
                    <span className="font-mono text-[10px] text-blue-300">AI FOLLOW-UP 1</span>
                    <p className="mt-1 text-white">
                      &ldquo;How does your firewall detect semantic prompt attacks?&rdquo;
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                    <span className="font-mono text-[10px] text-slate-400">CANDIDATE</span>
                    <p className="mt-1 text-slate-200">&ldquo;It uses TF-IDF similarity.&rdquo;</p>
                  </div>
                  <div className="rounded-lg border border-blue-500/30 bg-blue-500/[0.06] p-3">
                    <span className="font-mono text-[10px] text-blue-300">AI FOLLOW-UP 2</span>
                    <p className="mt-1 text-white">
                      &ldquo;Why choose TF-IDF over transformer sentence embeddings, and what are its
                      limitations on paraphrased jailbreaks?&rdquo;
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                    <span className="font-semibold text-white flex items-center gap-2">
                      <FileSearch className="h-4 w-4 text-blue-400" />
                      Senior Backend &amp; AI Engineer
                    </span>
                    <span className="font-mono font-bold text-emerald-400">84% Match</span>
                  </div>
                  <div>
                    <p className="font-mono text-[11px] text-slate-400 mb-2">MATCHED SKILLS</p>
                    <div className="flex flex-wrap gap-1.5">
                      {["Python", "FastAPI", "SQL", "Docker", "Machine Learning", "React"].map(
                        (s) => (
                          <span
                            key={s}
                            className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs text-emerald-300"
                          >
                            {s}
                          </span>
                        )
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-[11px] text-slate-400 mb-2">
                      MISSING SKILLS IDENTIFIED
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {["Kubernetes", "System Design"].map((s) => (
                        <span
                          key={s}
                          className="rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-xs text-amber-300"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Studio Casting Roster (AI Interviewers) */}
      <section id="interviewers" className="py-20 border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="font-mono text-xs uppercase tracking-widest text-blue-400">
              AI-Generated Interviewer Roster
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white">
              Choose Presentation, Accent, Role &amp; Temperament
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AI_INTERVIEWERS.map((person) => (
              <div
                key={person.name}
                className="studio-surface rounded-xl p-5 flex flex-col justify-between hover:border-white/20 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] font-display text-sm font-bold text-white">
                        {person.initials}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white">{person.name}</h3>
                        <p className="text-xs text-blue-400">{person.role}</p>
                      </div>
                    </div>
                    <span className="rounded border border-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                      AI-Generated
                    </span>
                  </div>
                  <p className="mt-4 text-xs text-slate-300 leading-relaxed">{person.focus}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center justify-between font-mono text-[11px] text-slate-400">
                  <span>{person.style}</span>
                  <span>{person.accent}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Rubric Analytics + Sample Feedback */}
      <section className="py-20 border-b border-white/[0.06] bg-[#080C16]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 studio-surface rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-blue-400" />
                  <span className="text-sm font-semibold text-white">Sample Rubric Scorecard</span>
                </div>
                <span className="font-mono text-xl font-bold text-emerald-400">85 / 100</span>
              </div>
              <div className="space-y-4">
                {[
                  ["Technical Knowledge", 85],
                  ["Communication Clarity", 82],
                  ["Project Understanding", 91],
                  ["Problem Solving", 78],
                  ["Answer Relevance", 88],
                ].map(([label, score]) => (
                  <div key={String(label)}>
                    <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                      <span>{label}</span>
                      <span className="font-mono">{score}/100</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest text-blue-400">
                Transparent Evaluation &amp; Career Coach
              </p>
              <h2 className="font-display text-3xl font-bold text-white">
                Actionable Diagnostics Without Opaque Biometrics
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Every completed session produces structured strengths, missing concepts, improved
                answer frameworks, downloadable PDF reports, and daily Career Coach tasks—without
                making unscientific claims about facial honesty or personality.
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-xl font-bold text-white">
                Sample Demonstration Feedback
              </h3>
              <span className="font-mono text-[11px] text-slate-400">
                Clearly identified sample content
              </span>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {SAMPLE_TESTIMONIALS.map((item) => (
                <div key={item.name} className="studio-surface rounded-xl p-5 flex flex-col justify-between">
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                  <div className="mt-5 pt-3 border-t border-white/[0.07]">
                    <p className="text-xs font-semibold text-white">{item.name}</p>
                    <p className="text-[11px] text-slate-400">{item.context}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Free Launch Access Pricing */}
      <section id="pricing" className="py-20 border-b border-white/[0.06]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                Open Launch Access
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">
                Currently 100% Free of Cost
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              All core, coding, and AI coaching tools are unlocked free during open launch. Paid INR
              tiers remain optional for future scale.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                tier: "Community Free",
                price: "₹0",
                desc: "Full platform access unlocked free during launch.",
                features: [
                  "Live photorealistic AI interviews",
                  "PDF/DOCX resume & JD matching",
                  "Isolated Monaco Coding Studio",
                  "PDF scorecards & AI Career Coach",
                ],
                highlight: true,
              },
              {
                tier: "Pro (Future INR)",
                price: "Free Now",
                desc: "Future ₹999/mo tier — currently included free.",
                features: [
                  "Expanded monthly interview loops",
                  "Advanced resume & JD gap tracking",
                  "Technical, HR & Coding modes",
                  "Downloadable PDF evaluation reports",
                ],
                highlight: false,
              },
              {
                tier: "Premium (Future INR)",
                price: "Free Now",
                desc: "Future ₹2,499/mo tier — currently included free.",
                features: [
                  "Photorealistic WebRTC avatar streams",
                  "4-agent corporate panel interviews",
                  "Coding Studio + complexity review",
                  "Consent video replay & Career Coach",
                ],
                highlight: false,
              },
            ].map((plan) => (
              <div
                key={plan.tier}
                className={`studio-surface rounded-xl p-6 flex flex-col justify-between ${
                  plan.highlight ? "border-blue-500/60" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-white">{plan.tier}</h3>
                    {plan.highlight && (
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                        ACTIVE NOW
                      </span>
                    )}
                  </div>
                  <p className="mt-3 font-display text-3xl font-extrabold text-white">
                    {plan.price}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400">{plan.desc}</p>
                  <ul className="mt-5 space-y-2.5 text-xs text-slate-300">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-blue-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/register"
                  className={`mt-7 inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition-colors ${
                    plan.highlight
                      ? "bg-white text-[#060911] hover:bg-slate-200"
                      : "border border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.07]"
                  }`}
                >
                  Enter Studio Free
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. FAQ */}
      <section id="faq" className="py-20 border-b border-white/[0.06] bg-[#080C16]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center mb-10">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-4 text-xs sm:text-sm text-slate-400 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. Enterprise Footer */}
      <footer className="bg-[#060911] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-white text-[#060911] font-display font-extrabold text-xs">
              IX
            </div>
            <div>
              <span className="font-display font-bold text-sm text-white">InterviewX AI</span>
              <p className="text-[11px] text-slate-500">
                Face the Interview. Master the Experience. Get Hired.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs text-slate-400">
            <Link to="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-white transition-colors">
              Create Account
            </Link>
            <span className="font-mono text-[11px] text-slate-500">
              AI-Generated Interviewers Disclosed
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
