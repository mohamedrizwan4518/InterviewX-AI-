import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  Code2,
  FileSearch,
  Globe,
  ShieldCheck,
  Terminal,
  Users,
  Video,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { TRANSLATIONS } from "../i18n/translations";
import { api } from "../services/api";
import { useUiStore } from "../stores/uiStore";
import type { Interviewer } from "../types";

const HERO_SCENARIOS = [
  {
    id: "resume",
    label: "Resume Probe",
    slug: "priya-nair-tech",
    interviewer: "Priya Nair (AI)",
    role: "Staff Technical Engineer",
    state: "Speaking • Lip-Sync",
    accentColor: "from-cyan-500 to-blue-500",
    candidateLine:
      "I built an AI semantic firewall using TF-IDF similarity to inspect incoming prompts.",
    aiFollowUp:
      "Why did you choose TF-IDF over transformer sentence embeddings, and what latency budget did you target under load?",
    memoryTag: "Resume Project • Semantic Firewall",
  },
  {
    id: "system",
    label: "System Design",
    slug: "arjun-mehta-em",
    interviewer: "Arjun Mehta (AI)",
    role: "Engineering Manager",
    state: "Listening • VAD Ready",
    accentColor: "from-violet-500 to-indigo-500",
    candidateLine:
      "We partitioned the WebSocket gateway by session ID and buffered audio frames in Redis.",
    aiFollowUp:
      "If a regional Redis shard fails mid-interview, how do you preserve conversational memory without dropping the WebRTC stream?",
    memoryTag: "Architecture • High Availability",
  },
  {
    id: "behavioral",
    label: "HR Behavioral",
    slug: "marcus-vance-hr",
    interviewer: "Marcus Vance (AI)",
    role: "Principal HR Manager",
    state: "Evaluating • STAR",
    accentColor: "from-emerald-500 to-teal-500",
    candidateLine:
      "Our release slipped by two days when an API contract changed, so I aligned QA and backend.",
    aiFollowUp:
      "Walk me through the exact trade-off you negotiated with stakeholders and how you measured recovery afterward.",
    memoryTag: "Leadership • Conflict Resolution",
  },
];

const INTERVIEW_TYPES = [
  { name: "HR Interview", color: "border-cyan-400/30 bg-cyan-500/10 text-cyan-200" },
  { name: "Technical Interview", color: "border-blue-400/30 bg-blue-500/10 text-blue-200" },
  { name: "Managerial Interview", color: "border-violet-400/30 bg-violet-500/10 text-violet-200" },
  { name: "Resume-Based", color: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" },
  { name: "Project-Based", color: "border-indigo-400/30 bg-indigo-500/10 text-indigo-200" },
  { name: "Company-Specific", color: "border-amber-400/30 bg-amber-500/10 text-amber-200" },
  { name: "Live Coding", color: "border-sky-400/30 bg-sky-500/10 text-sky-200" },
  { name: "System Design", color: "border-purple-400/30 bg-purple-500/10 text-purple-200" },
  { name: "Stress Simulation", color: "border-rose-400/30 bg-rose-500/10 text-rose-200" },
  { name: "Panel Interview", color: "border-teal-400/30 bg-teal-500/10 text-teal-200" },
  { name: "Group Discussion", color: "border-blue-400/30 bg-blue-500/10 text-blue-200" },
  { name: "Case Study", color: "border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-200" },
  { name: "Final HR", color: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" },
  { name: "Full Recruitment Loop", color: "border-cyan-400/30 bg-cyan-500/10 text-cyan-200" },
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

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      "The adaptive cross-questioning caught a shallow explanation in my caching layer and pressed me on consistency trade-offs—almost identical to my final onsite.",
    name: "Sample Candidate A",
    context: "Sample Demonstration Feedback • Backend Systems Track",
    accent: "border-t-cyan-400",
  },
  {
    quote:
      "Practicing inside a real Teams-style video interface with natural voice interruptions removed the awkwardness of remote technical screens.",
    name: "Sample Candidate B",
    context: "Sample Demonstration Feedback • Applied AI Track",
    accent: "border-t-violet-400",
  },
  {
    quote:
      "Comparing my PDF resume against a target job description surfaced three missing competencies before I applied, and the rubric broke down where my answers lacked metrics.",
    name: "Sample Candidate C",
    context: "Sample Demonstration Feedback • Engineering Lead Track",
    accent: "border-t-emerald-400",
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

function VoiceBars({ active }: { active: boolean }) {
  return (
    <div className="flex items-end gap-0.5 h-4">
      {[0.4, 0.9, 0.6, 1.0, 0.5].map((h, i) => (
        <motion.span
          key={i}
          className="w-1 rounded-full bg-gradient-to-t from-cyan-400 to-blue-400"
          animate={active ? { height: ["25%", `${h * 100}%`, "30%"] } : { height: "30%" }}
          transition={{ duration: 0.6 + i * 0.12, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroTab, setHeroTab] = useState(0);
  const [intelTab, setIntelTab] = useState<"probe" | "match">("probe");
  const language = useUiStore((s) => s.language);
  const t = TRANSLATIONS[language];
  const scenario = HERO_SCENARIOS[heroTab];

  const { data: interviewers = [] } = useQuery<Interviewer[]>({
    queryKey: ["public-interviewers"],
    queryFn: async () => (await api.get("/interviewers")).data,
  });

  const activePreviewInterviewer =
    interviewers.find((i) => i.slug === scenario.slug) ?? interviewers[0];

  return (
    <div className="min-h-screen text-slate-100">
      <Navbar />

      {/* 1. Vibrant Editorial Hero with Live Human Video Preview */}
      <section className="relative border-b border-blue-400/15 bg-grid-subtle overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <motion.div
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-medium text-cyan-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Photorealistic WebRTC Interviews • Free Open Launch
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-[52px] leading-[1.07]">
                {t.heroTitlePrefix}{" "}
                <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                  {t.heroTitleHighlight}
                </span>
              </h1>

              <p className="max-w-xl text-base sm:text-[17px] text-slate-300 leading-relaxed">
                {t.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl btn-vibrant px-6 py-3.5 text-sm"
                >
                  {t.ctaStart}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#interviewers"
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-6 py-3.5 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/20 transition-colors"
                >
                  <Video className="h-4 w-4 text-cyan-300" />
                  Meet AI Interviewers
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                {[
                  ["14", "Interview Modes", "text-cyan-300 border-cyan-500/25 bg-cyan-500/5"],
                  ["6", "Live Video Hosts", "text-blue-300 border-blue-500/25 bg-blue-500/5"],
                  ["5", "Coding Languages", "text-violet-300 border-violet-500/25 bg-violet-500/5"],
                  ["₹0", "100% Free Now", "text-emerald-300 border-emerald-500/25 bg-emerald-500/5"],
                ].map(([num, label, cls]) => (
                  <motion.div
                    key={label}
                    whileHover={{ y: -3 }}
                    className={`rounded-xl border px-3.5 py-2.5 ${cls}`}
                  >
                    <div className="font-mono text-xl font-bold">{num}</div>
                    <div className="text-[11px] text-slate-300">{label}</div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Right: Interactive Live Video & Transcript Preview */}
            <motion.div
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="studio-surface rounded-2xl overflow-hidden shadow-2xl shadow-blue-950/50">
                {/* Top Interactive Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-400/15 bg-[#091025] px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 font-mono text-[11px] text-cyan-300">
                      live-interview-preview
                    </span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-[#0E1733] p-1 text-[11px]">
                    {HERO_SCENARIOS.map((item, idx) => (
                      <button
                        key={item.id}
                        onClick={() => setHeroTab(idx)}
                        className={`relative rounded-md px-2.5 py-1 font-medium transition-colors ${
                          heroTab === idx ? "text-white" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {heroTab === idx && (
                          <motion.span
                            layoutId="hero-tab-pill"
                            className={`absolute inset-0 rounded-md bg-gradient-to-r ${item.accentColor}`}
                            transition={{ type: "spring", stiffness: 360, damping: 28 }}
                          />
                        )}
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {/* Video + Header */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-5 relative aspect-video sm:aspect-[4/3] rounded-xl overflow-hidden border border-blue-400/30 bg-[#070B1A]">
                      {activePreviewInterviewer?.preview_video_url ? (
                        <video
                          key={activePreviewInterviewer.preview_video_url}
                          src={activePreviewInterviewer.preview_video_url}
                          poster={activePreviewInterviewer.preview_image_url ?? undefined}
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-600/30 to-violet-600/30 text-xs text-slate-300">
                          WebRTC Avatar Stage
                        </div>
                      )}
                      <span className="absolute top-2 left-2 rounded-md bg-black/65 backdrop-blur px-2 py-0.5 text-[10px] font-semibold text-cyan-200 border border-cyan-400/30">
                        AI-Generated
                      </span>
                    </div>

                    <div className="sm:col-span-7 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-white">{scenario.interviewer}</div>
                          <div className="text-xs text-cyan-300">{scenario.role}</div>
                        </div>
                        <VoiceBars active />
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        {scenario.state}
                      </span>
                      <p className="text-[11px] text-slate-400">
                        Real Tavus streaming replica preview • Dynamic Gemini/OpenAI conversation
                      </p>
                    </div>
                  </div>

                  {/* Animated Dialogue */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={scenario.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-2.5 border-y border-blue-400/15 py-3.5 text-xs"
                    >
                      <div className="rounded-xl border border-white/[0.08] bg-[#0B132B] p-3">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                          Candidate Spoken Input
                        </span>
                        <p className="mt-1 text-slate-200">&ldquo;{scenario.candidateLine}&rdquo;</p>
                      </div>
                      <div className="rounded-xl border border-blue-400/35 bg-gradient-to-r from-blue-600/15 to-indigo-600/15 p-3">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                          Adaptive AI Cross-Question
                        </span>
                        <p className="mt-1 text-white">&ldquo;{scenario.aiFollowUp}&rdquo;</p>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-indigo-300">{scenario.memoryTag}</span>
                    <span className="text-emerald-300">VAD Barge-In Active</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Photorealistic AI Interviewer Video Showcase */}
      <section id="interviewers" className="py-20 border-b border-blue-400/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                Photorealistic Video Interviewers
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">
                Meet Your Live Corporate AI Panel
              </h2>
            </div>
            <p className="text-xs text-slate-300 max-w-md">
              Real photorealistic human streaming replicas (Tavus CVI) paired with distinct voices,
              accents, and interview styles—always clearly disclosed as AI-generated.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {interviewers.map((person, idx) => (
              <motion.div
                key={person.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                whileHover={{ y: -5 }}
                className="studio-surface rounded-2xl overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="relative aspect-video bg-[#080D1F] overflow-hidden border-b border-blue-400/15">
                    {person.preview_video_url ? (
                      <video
                        src={person.preview_video_url}
                        poster={person.preview_image_url ?? undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-600/25 via-indigo-600/20 to-cyan-500/20 text-sm text-cyan-200">
                        <Video className="h-6 w-6 mr-2" />
                        Live WebRTC Video Ready
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0B1226] to-transparent" />
                    <span className="absolute top-3 left-3 rounded-md bg-blue-600/85 backdrop-blur px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      AI-Generated
                    </span>
                    <span className="absolute top-3 right-3 rounded-md bg-black/60 backdrop-blur px-2 py-0.5 font-mono text-[10px] text-cyan-200 capitalize">
                      {person.gender_presentation}
                    </span>
                  </div>

                  <div className="p-5">
                    <h3 className="font-display text-lg font-bold text-white">{person.name}</h3>
                    <p className="text-xs font-semibold text-cyan-300">{person.role_title}</p>
                    <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">{person.bio}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
                  <span className="rounded-md bg-indigo-500/15 border border-indigo-400/25 px-2 py-0.5 text-indigo-200">
                    {person.interview_style}
                  </span>
                  <span className="font-mono text-slate-400">{person.accent}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Architectural Workflow Strip */}
      <section id="how-it-works" className="py-16 border-b border-blue-400/10 bg-[#080F24]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
            {[
              {
                step: "01",
                title: "Ingest Resume & JD",
                desc: "Extract skills, projects, and experience from PDF/DOCX via PyMuPDF & Qdrant RAG.",
                bar: "from-cyan-400 to-blue-500",
              },
              {
                step: "02",
                title: "Pick Video Interviewer",
                desc: "Select mode, company template, difficulty, language, and live photorealistic host.",
                bar: "from-blue-500 to-indigo-500",
              },
              {
                step: "03",
                title: "Live WebRTC Round",
                desc: "Converse naturally with barge-in interruption and solve problems in Monaco Studio.",
                bar: "from-indigo-500 to-violet-500",
              },
              {
                step: "04",
                title: "Scorecard & Coach",
                desc: "Download transparent PDF rubric reports and generate your daily Career Coach roadmap.",
                bar: "from-emerald-400 to-cyan-500",
              },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="studio-surface rounded-xl p-5"
              >
                <div className={`h-1 w-14 rounded-full bg-gradient-to-r ${item.bar} mb-4`} />
                <span className="font-mono text-xs text-cyan-300">{item.step}</span>
                <h3 className="mt-1.5 font-display text-base font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Colorful Bento Capabilities */}
      <section id="features" className="py-20 border-b border-blue-400/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-violet-300">
              Platform Capabilities
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white">
              Complete Corporate Simulation Architecture
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <motion.div
              whileHover={{ y: -4 }}
              className="lg:col-span-7 studio-surface rounded-2xl p-6 border-t-2 border-t-blue-500 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-blue-500/15 p-2 text-blue-300">
                    <Video className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[11px] text-cyan-300">WEBRTC STREAMING</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Teams &amp; Meet Style Video Room
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Real-time WebRTC avatar streaming via Tavus CVI, HeyGen LiveAvatar, and Simli with
                  camera/mic controls, screen sharing, captions, and consent-gated video replay.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 font-mono text-[11px]">
                {[
                  ["Idle", "bg-slate-700/60 text-slate-200"],
                  ["Speaking", "bg-emerald-500/20 text-emerald-300"],
                  ["Listening", "bg-blue-500/20 text-blue-300"],
                  ["Thinking", "bg-amber-500/20 text-amber-300"],
                  ["Interrupted", "bg-orange-500/20 text-orange-300"],
                ].map(([st, cls]) => (
                  <span key={st} className={`rounded-md px-2.5 py-1 ${cls}`}>
                    {st}
                  </span>
                ))}
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -4 }}
              className="lg:col-span-5 studio-surface rounded-2xl p-6 border-t-2 border-t-cyan-400 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-300">
                    <Globe className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[11px] text-cyan-300">VAD + MULTILINGUAL</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Natural Barge-In &amp; Multilingual UI
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Speak anytime to interrupt the interviewer naturally via Web Audio VAD. Switch
                  both UI and interview sessions across English, Tamil, and Hindi.
                </p>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-2 text-center font-mono text-xs">
                {[
                  ["English", "border-blue-400/30 bg-blue-500/10 text-blue-200"],
                  ["தமிழ்", "border-cyan-400/30 bg-cyan-500/10 text-cyan-200"],
                  ["हिन्दी", "border-violet-400/30 bg-violet-500/10 text-violet-200"],
                ].map(([lang, cls]) => (
                  <div key={lang} className={`rounded-lg border py-2 ${cls}`}>
                    {lang}
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -4 }}
              className="lg:col-span-5 studio-surface rounded-2xl p-6 border-t-2 border-t-violet-500 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-violet-500/15 p-2 text-violet-300">
                    <Users className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[11px] text-violet-300">4-AGENT PANEL</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Coordinated Corporate Panel
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  HR Manager, Technical Lead, Senior Engineer, and Hiring Manager collaborate via
                  shared session memory without repeating questions.
                </p>
              </div>
              <div className="mt-6 space-y-1.5 text-xs text-slate-200">
                {[
                  "HR Manager — Communication & STAR",
                  "Technical Lead — Core Stack & SQL",
                  "Senior Engineer — Architecture & Scale",
                  "Hiring Manager — Ownership & Fit",
                ].map((r) => (
                  <div
                    key={r}
                    className="flex items-center gap-2 rounded-lg border border-violet-400/20 bg-violet-500/10 px-3 py-1.5"
                  >
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -4 }}
              className="lg:col-span-7 studio-surface rounded-2xl p-6 border-t-2 border-t-amber-400 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-amber-500/15 p-2 text-amber-300">
                    <Code2 className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-[11px] text-amber-300">ISOLATED SANDBOX</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Monaco Live Coding Studio &amp; Complexity Review
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Code in Python, JavaScript, Java, C++, and SQL with automated test cases and AI
                  time/space complexity review—running inside an isolated execution microservice.
                </p>
              </div>
              <div className="mt-5 rounded-xl border border-amber-400/20 bg-[#070B1A] p-3.5 font-mono text-[11px]">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="flex items-center gap-1.5 text-amber-300">
                    <Terminal className="h-3.5 w-3.5" />
                    isolated-sandbox :8090
                  </span>
                  <span className="text-emerald-400">2/2 test cases passed • 14ms</span>
                </div>
                <pre className="overflow-x-auto text-cyan-200">
{`def two_sum(nums, target):
    seen = {}
    for i, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], i]
        seen[x] = i`}
                </pre>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 5. 14 Modes & Company Templates */}
      <section className="py-16 border-b border-blue-400/10 bg-[#080F24]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                14 Modes • 14 Company Templates
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-white">
                Tailored to Every Corporate Interview Format
              </h2>
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              Templates are practice simulations based on publicly known role competencies—not
              endorsed or confidential company questions.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {INTERVIEW_TYPES.map((mode) => (
              <span
                key={mode.name}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${mode.color}`}
              >
                {mode.name}
              </span>
            ))}
          </div>

          <div className="border-t border-blue-400/15 pt-5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-3">
              Company Practice Templates
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-blue-200">
              {COMPANIES.map((c) => (
                <span key={c} className="hover:text-cyan-300 transition-colors">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Resume Intelligence Explorer */}
      <section className="py-20 border-b border-blue-400/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                Resume Intelligence + Qdrant RAG
              </p>
              <h2 className="font-display text-3xl font-bold text-white">
                Questions Grounded in Your Actual Projects
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Upload PDF or DOCX resumes to compute completeness, index chunks into Qdrant vector
                search, identify missing JD skills, and drive architectural cross-questioning.
              </p>
              <div className="flex gap-2.5 pt-2">
                <button
                  onClick={() => setIntelTab("probe")}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                    intelTab === "probe"
                      ? "btn-vibrant"
                      : "border border-blue-400/25 bg-blue-500/10 text-slate-200"
                  }`}
                >
                  Cross-Questioning Trace
                </button>
                <button
                  onClick={() => setIntelTab("match")}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                    intelTab === "match"
                      ? "btn-vibrant"
                      : "border border-blue-400/25 bg-blue-500/10 text-slate-200"
                  }`}
                >
                  JD Skill Gap Match
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 studio-surface rounded-2xl p-6">
              {intelTab === "probe" ? (
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between border-b border-blue-400/15 pb-3 font-mono text-[11px] text-cyan-300">
                    <span>ADAPTIVE CROSS-QUESTIONING TRACE</span>
                    <span className="text-emerald-400">CONTEXT GROUNDED</span>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-[#0B132B] p-3">
                    <span className="font-mono text-[10px] text-emerald-300">CANDIDATE</span>
                    <p className="mt-1 text-slate-200">&ldquo;I developed an AI-powered firewall.&rdquo;</p>
                  </div>
                  <div className="rounded-xl border border-blue-400/30 bg-blue-500/10 p-3">
                    <span className="font-mono text-[10px] text-cyan-300">AI FOLLOW-UP 1</span>
                    <p className="mt-1 text-white">
                      &ldquo;How does your firewall detect semantic prompt attacks?&rdquo;
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/[0.08] bg-[#0B132B] p-3">
                    <span className="font-mono text-[10px] text-emerald-300">CANDIDATE</span>
                    <p className="mt-1 text-slate-200">&ldquo;It uses TF-IDF similarity.&rdquo;</p>
                  </div>
                  <div className="rounded-xl border border-violet-400/30 bg-violet-500/10 p-3">
                    <span className="font-mono text-[10px] text-violet-300">AI FOLLOW-UP 2</span>
                    <p className="mt-1 text-white">
                      &ldquo;Why choose TF-IDF over transformer sentence embeddings, and what are its
                      limitations on paraphrased jailbreaks?&rdquo;
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="flex items-center justify-between border-b border-blue-400/15 pb-3">
                    <span className="font-semibold text-white flex items-center gap-2">
                      <FileSearch className="h-4 w-4 text-cyan-400" />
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
                            className="rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-xs text-emerald-300"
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
                          className="rounded-md border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 font-mono text-xs text-amber-300"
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

      {/* 7. Rubric Scorecard + Sample Feedback */}
      <section className="py-20 border-b border-blue-400/10 bg-[#080F24]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 studio-surface rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-cyan-400" />
                  <span className="text-sm font-semibold text-white">Sample Rubric Scorecard</span>
                </div>
                <span className="font-mono text-xl font-bold text-emerald-400">85 / 100</span>
              </div>
              <div className="space-y-4">
                {[
                  ["Technical Knowledge", 85, "from-blue-500 to-cyan-400"],
                  ["Communication Clarity", 82, "from-indigo-500 to-blue-400"],
                  ["Project Understanding", 91, "from-emerald-500 to-teal-400"],
                  ["Problem Solving", 78, "from-violet-500 to-indigo-400"],
                  ["Answer Relevance", 88, "from-cyan-500 to-emerald-400"],
                ].map(([label, score, grad]) => (
                  <div key={String(label)}>
                    <div className="flex justify-between text-xs text-slate-200 mb-1.5">
                      <span>{label}</span>
                      <span className="font-mono">{score}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#070B1A] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${score}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7 }}
                        className={`h-full rounded-full bg-gradient-to-r ${grad}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                Transparent Evaluation &amp; Career Coach
              </p>
              <h2 className="font-display text-3xl font-bold text-white">
                Actionable Diagnostics &amp; Downloadable PDF Scorecards
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Every completed interview produces transparent strengths, missing technical
                concepts, improved answer frameworks, downloadable PDF reports, and daily AI Career
                Coach tasks—without claiming to infer honesty from facial expressions.
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-xl font-bold text-white">
                Sample Demonstration Feedback
              </h3>
              <span className="rounded-md border border-blue-400/25 bg-blue-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-200">
                Clearly identified sample content
              </span>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {SAMPLE_TESTIMONIALS.map((item) => (
                <div
                  key={item.name}
                  className={`studio-surface rounded-2xl p-5 border-t-2 ${item.accent} flex flex-col justify-between`}
                >
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                  <div className="mt-5 pt-3 border-t border-white/[0.08]">
                    <p className="text-xs font-semibold text-white">{item.name}</p>
                    <p className="text-[11px] text-slate-400">{item.context}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Free Launch Access Pricing */}
      <section id="pricing" className="py-20 border-b border-blue-400/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                Open Launch Access
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">
                100% Free of Cost During Launch
              </h2>
            </div>
            <p className="text-xs text-slate-300 max-w-md">
              All core, coding, and AI coaching tools are unlocked free of charge right now. Paid INR
              tiers remain optional for future scale.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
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
              <motion.div
                key={plan.tier}
                whileHover={{ y: -4 }}
                className={`studio-surface rounded-2xl p-6 flex flex-col justify-between ${
                  plan.highlight ? "border-cyan-400/60 ring-1 ring-cyan-400/30" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-white">{plan.tier}</h3>
                    {plan.highlight && (
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                        ACTIVE NOW
                      </span>
                    )}
                  </div>
                  <p className="mt-3 font-display text-3xl font-extrabold text-white">
                    {plan.price}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300">{plan.desc}</p>
                  <ul className="mt-5 space-y-2.5 text-xs text-slate-200">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/register"
                  className={`mt-7 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-all ${
                    plan.highlight
                      ? "btn-vibrant"
                      : "border border-blue-400/25 bg-blue-500/10 text-blue-200 hover:bg-blue-500/20"
                  }`}
                >
                  Start Free Interview
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section id="faq" className="py-20 border-b border-blue-400/10 bg-[#080F24]/40">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-center mb-10">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="studio-surface rounded-xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-semibold text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-cyan-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-blue-400/15 px-6 py-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="bg-[#070B1A] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <span className="font-display font-bold text-sm text-white">InterviewX AI</span>
              <p className="text-[11px] text-slate-400">
                Face the Interview. Master the Experience. Get Hired.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs text-slate-300">
            <Link to="/login" className="hover:text-cyan-300 transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-cyan-300 transition-colors">
              Create Account
            </Link>
            <span className="font-mono text-[11px] text-cyan-300/80">
              AI-Generated Interviewers Disclosed
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
