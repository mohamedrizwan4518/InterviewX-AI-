import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Check,
  ChevronDown,
  Code2,
  FileSearch,
  Globe,
  Terminal,
  Users,
  Video,
  Volume2,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { ScrollCinemaShowcase } from "../components/ScrollCinemaShowcase";
import { TRANSLATIONS } from "../i18n/translations";
import { api } from "../services/api";
import { useUiStore } from "../stores/uiStore";
import { speakAsInterviewer } from "../utils/speechVoice";
import type { Interviewer } from "../types";

const HERO_SCENARIOS = [
  {
    id: "resume",
    label: "Resume Probe",
    slug: "priya-nair-tech",
    interviewer: "Priya Nair (AI)",
    role: "Staff Technical Engineer",
    state: "Speaking • Lip-Sync",
    candidateLine:
      "I built an AI semantic firewall using TF-IDF similarity to inspect incoming prompts.",
    questions: {
      beginner: "Walk me through the architecture of your firewall and why you chose Python for it.",
      intermediate:
        "Why did you choose TF-IDF over transformer sentence embeddings, and what latency budget did you target?",
      advanced:
        "How would your TF-IDF classifier defend against paraphrased multi-turn jailbreaks at 10k RPS under strict p99 SLA?",
    },
    memoryTag: "Resume Project • Semantic Firewall",
  },
  {
    id: "system",
    label: "System Design",
    slug: "arjun-mehta-em",
    interviewer: "Arjun Mehta (AI)",
    role: "Engineering Manager",
    state: "Listening • VAD Ready",
    candidateLine:
      "We partitioned the WebSocket gateway by session ID and buffered audio frames in Redis.",
    questions: {
      beginner: "Why did you choose Redis instead of storing active session buffers in SQLite?",
      intermediate:
        "If a regional Redis shard fails mid-interview, how do you preserve conversational memory without dropping WebRTC?",
      advanced:
        "Design cross-region active-active WebSocket state failover with sub-150ms barge-in recovery.",
    },
    memoryTag: "Architecture • High Availability",
  },
  {
    id: "behavioral",
    label: "HR Behavioral",
    slug: "marcus-vance-hr",
    interviewer: "Marcus Vance (AI)",
    role: "Principal HR Manager",
    state: "Evaluating • STAR",
    candidateLine:
      "Our release slipped by two days when an API contract changed, so I aligned QA and backend.",
    questions: {
      beginner: "What was your specific role in coordinating between QA and backend during that slip?",
      intermediate:
        "Walk me through the exact trade-off you negotiated with stakeholders and how you measured recovery.",
      advanced:
        "If executive leadership pushed back on delaying launch by 48 hours, how would you defend the risk posture?",
    },
    memoryTag: "Leadership • Conflict Resolution",
  },
];

const COMPANY_DETAILS = [
  {
    name: "Google",
    style: "Algorithmic & System Design",
    focus: ["DSA & Time Complexity", "Large-Scale Distributed Systems", "Ambiguity Handling", "Clean Code"],
  },
  {
    name: "Microsoft",
    style: "Collaborative Engineering & Design",
    focus: ["System Architecture", "Data Structures", "Growth Mindset", "Cloud & DevOps"],
  },
  {
    name: "Amazon",
    style: "Leadership Principles + Coding",
    focus: ["Leadership Principles (STAR)", "Scalable Services", "Operational Excellence", "DSA"],
  },
  {
    name: "IBM",
    style: "Enterprise Cloud & AI",
    focus: ["Cloud Architecture", "Enterprise Python/Java", "Client Communication", "Security"],
  },
  {
    name: "JPMorgan Chase",
    style: "High-Reliability FinTech Systems",
    focus: ["Concurrency & Transactions", "SQL Optimization", "Risk Ownership", "Resilience"],
  },
  {
    name: "Deloitte",
    style: "Advisory Case + Technical Depth",
    focus: ["Business Impact", "Data & Analytics", "Structured Communication", "Architecture"],
  },
];

const RUBRIC_TRACKS = {
  backend: {
    label: "Backend Systems",
    overall: 86,
    scores: [
      ["Technical Knowledge", 88],
      ["Communication Clarity", 82],
      ["Project Understanding", 91],
      ["Problem Solving", 84],
      ["Answer Relevance", 87],
    ],
  },
  ai: {
    label: "Applied AI / ML",
    overall: 89,
    scores: [
      ["Technical Knowledge", 92],
      ["Communication Clarity", 84],
      ["Project Understanding", 93],
      ["Problem Solving", 86],
      ["Answer Relevance", 90],
    ],
  },
  leadership: {
    label: "Engineering Leadership",
    overall: 83,
    scores: [
      ["Technical Knowledge", 80],
      ["Communication Clarity", 90],
      ["Project Understanding", 85],
      ["Problem Solving", 79],
      ["Answer Relevance", 84],
    ],
  },
} as const;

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

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      "The adaptive cross-questioning caught a shallow explanation in my caching layer and pressed me on consistency trade-offs—almost identical to my final onsite.",
    name: "Sample Candidate A",
    context: "Sample Demonstration Feedback • Backend Systems Track",
  },
  {
    quote:
      "Practicing inside a realistic corporate video room with natural voice interruptions removed the awkwardness of remote technical screens.",
    name: "Sample Candidate B",
    context: "Sample Demonstration Feedback • Applied AI Track",
  },
  {
    quote:
      "Comparing my PDF resume against a target job description surfaced missing competencies before I applied, and the rubric broke down where my answers lacked metrics.",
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
    a: "Yes. InterviewX AI includes client-side Voice Activity Detection (VAD) and explicit barge-in handling over WebSockets so the interviewer stops speaking and yields the floor when you begin talking.",
  },
  {
    q: "How are resumes and optional session recordings protected?",
    a: "Recording is strictly off by default and requires explicit opt-in consent. API keys remain exclusively on the backend, and you can permanently delete uploaded resumes or recordings at any time.",
  },
  {
    q: "Are company templates official or leaked interview questions?",
    a: "No. Company templates (Google, Microsoft, Amazon, IBM, JPMorgan Chase, Deloitte, etc.) are practice simulations structured around publicly known competencies and role requirements—never confidential or endorsed questions.",
  },
];

function VoiceBars() {
  return (
    <div className="flex items-end gap-0.5 h-4">
      {[0.45, 0.9, 0.6, 1.0, 0.5].map((h, i) => (
        <motion.span
          key={i}
          className="w-1 rounded-full"
          style={{ backgroundColor: "var(--accent-primary)" }}
          animate={{ height: ["28%", `${h * 100}%`, "32%"] }}
          transition={{ duration: 0.65 + i * 0.12, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroTab, setHeroTab] = useState(0);
  const [heroDifficulty, setHeroDifficulty] = useState<"beginner" | "intermediate" | "advanced">(
    "intermediate"
  );
  const [genderFilter, setGenderFilter] = useState<"all" | "female" | "male">("all");
  const [roleTrack, setRoleTrack] = useState<"all" | "engineering" | "leadership">("all");
  const [speakingHost, setSpeakingHost] = useState<string | null>(null);
  const [selectedCompany, setSelectedCompany] = useState(0);
  const [rubricTrack, setRubricTrack] = useState<keyof typeof RUBRIC_TRACKS>("backend");
  const [intelTab, setIntelTab] = useState<"probe" | "match">("probe");
  const [heroSpeaking, setHeroSpeaking] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 24,
    restDelta: 0.001,
  });

  const language = useUiStore((s) => s.language);
  const t = TRANSLATIONS[language];
  const scenario = HERO_SCENARIOS[heroTab];
  const company = COMPANY_DETAILS[selectedCompany];
  const rubric = RUBRIC_TRACKS[rubricTrack];

  const { data: interviewers = [] } = useQuery<Interviewer[]>({
    queryKey: ["public-interviewers"],
    queryFn: async () => (await api.get("/interviewers")).data,
  });

  const activePreviewInterviewer =
    interviewers.find((i) => i.slug === scenario.slug) ?? interviewers[0];

  const filteredInterviewers = interviewers.filter((p) => {
    if (genderFilter !== "all" && p.gender_presentation !== genderFilter) return false;
    if (roleTrack === "all") return true;
    const txt = `${p.role_title} ${p.specialty}`.toLowerCase();
    const isEng = /engineer|architect|ai|ml|cloud|frontend|technical/.test(txt);
    return roleTrack === "engineering" ? isEng : !isEng;
  });

  return (
    <div className="min-h-screen bg-canvas text-slate-100">
      <Navbar />
      {/* Smooth Scroll Cinema Progress Ribbon */}
      <motion.div
        style={{ scaleX: smoothProgress, transformOrigin: "0% 50%" }}
        className="fixed top-16 left-0 right-0 z-40 h-[3px] bg-gradient-to-r from-sky-400 via-purple-400 to-amber-400 pointer-events-none"
      />

      {/* 1. Executive Editorial Hero with Interactive Live Studio */}
      <section className="relative border-b border-white/[0.08] overflow-hidden">
        <div className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-purple-500/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6 space-y-6"
            >
              <div className="inline-flex items-center gap-2 border-l-2 pl-3 font-mono text-[11px] uppercase tracking-widest accent-text"
                   style={{ borderColor: "var(--accent-primary)" }}>
                Executive Interview Simulation Studio
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-[52px] leading-[1.06]">
                {t.heroTitlePrefix}{" "}
                <span className="hero-gradient-text">{t.heroTitleHighlight}</span>
              </h1>

              <p className="max-w-xl text-base sm:text-[17px] text-slate-300 leading-relaxed">
                {t.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg btn-executive px-6 py-3.5 text-sm"
                >
                  {t.ctaStart}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#interviewers"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.15] bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-slate-100 hover:bg-white/[0.08] transition-colors"
                >
                  <Video className="h-4 w-4 accent-text" />
                  Watch Live Interviewers
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.08]">
                {[
                  ["14", "Corporate Modes"],
                  [String(interviewers.length || 12), "Video Hosts"],
                  ["5", "Coding Runtimes"],
                  ["₹0", "Open Launch"],
                ].map(([num, label]) => (
                  <div key={label} className="pt-1">
                    <div className="font-mono text-xl font-bold accent-text">{num}</div>
                    <div className="text-[11px] text-slate-400">{label}</div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right: Interactive Executive Video & Adaptive Question Simulator */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="studio-surface-accent rounded-2xl overflow-hidden">
                {/* Interactive Scenario Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-inset px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="font-mono text-[11px] text-slate-300">
                      interactive-studio-preview
                    </span>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-1 text-[11px]">
                    {HERO_SCENARIOS.map((item, idx) => (
                      <button
                        key={item.id}
                        onClick={() => setHeroTab(idx)}
                        className={`relative rounded-md px-2.5 py-1 font-semibold transition-colors ${
                          heroTab === idx ? "text-[#0B1120]" : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {heroTab === idx && (
                          <motion.span
                            layoutId="hero-tab-pill"
                            className="absolute inset-0 rounded-md"
                            style={{ backgroundColor: "var(--accent-primary)" }}
                            transition={{ type: "spring", stiffness: 360, damping: 28 }}
                          />
                        )}
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {/* Live Video Preview + Difficulty Selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-5 relative aspect-video sm:aspect-[4/3] rounded-xl overflow-hidden border border-white/[0.12] bg-inset">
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
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">
                          WebRTC Avatar Stage
                        </div>
                      )}
                      <span className="absolute top-2 left-2 rounded bg-black/75 px-2 py-0.5 text-[10px] font-semibold accent-text border border-white/10">
                        AI-Generated
                      </span>
                    </div>

                    <div className="sm:col-span-7 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-white">{scenario.interviewer}</div>
                          <div className="text-xs accent-text">{scenario.role}</div>
                        </div>
                        <VoiceBars />
                      </div>

                      {/* Interactive Difficulty Toggle */}
                      <div className="pt-1">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                          Test Adaptive Question Depth:
                        </span>
                        <div className="inline-flex rounded-lg border border-white/[0.1] bg-inset p-0.5 text-[11px]">
                          {(["beginner", "intermediate", "advanced"] as const).map((lvl) => (
                            <button
                              key={lvl}
                              onClick={() => setHeroDifficulty(lvl)}
                              className={`rounded-md px-2.5 py-1 capitalize font-medium transition-colors ${
                                heroDifficulty === lvl
                                  ? "accent-pill font-semibold"
                                  : "text-slate-400 hover:text-white"
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Animated Dialogue */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${scenario.id}-${heroDifficulty}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-2.5 border-y border-white/[0.08] py-3.5 text-xs"
                    >
                      <div className="rounded-lg border border-white/[0.08] bg-inset p-3">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                          Candidate Spoken Input
                        </span>
                        <p className="mt-1 text-slate-200">&ldquo;{scenario.candidateLine}&rdquo;</p>
                      </div>
                      <div className="rounded-lg accent-pill p-3">
                        <span className="font-mono text-[10px] uppercase tracking-wider">
                          AI Follow-Up ({heroDifficulty})
                        </span>
                        <p className="mt-1 text-white">&ldquo;{scenario.questions[heroDifficulty]}&rdquo;</p>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                    <span>{scenario.memoryTag}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          speakAsInterviewer(scenario.questions[heroDifficulty], {
                            gender: activePreviewInterviewer?.gender_presentation ?? "female",
                            slug: scenario.slug,
                            accent: activePreviewInterviewer?.accent ?? "English",
                            onStart: () => setHeroSpeaking(true),
                            onEnd: () => setHeroSpeaking(false),
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg accent-pill px-2.5 py-1 text-[11px] font-semibold hover:brightness-110 transition"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {heroSpeaking ? "Speaking Question..." : "Hear Question Aloud"}
                      </button>
                      <span className="text-emerald-400 hidden sm:inline">VAD Barge-In Active</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Smooth Apple-Style Scroll Cinema Reel + Interactive Labs */}
      <ScrollCinemaShowcase interviewers={interviewers} />

      {/* 2. Photorealistic AI Interviewer Video Showcase with Filter */}
      <section id="interviewers" className="py-20 border-b border-white/[0.07]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest accent-text">
                Photorealistic Video Interviewers
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">
                Meet Your Corporate AI Panel
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-white/[0.1] bg-inset p-1 text-xs">
                {[
                  ["all", "All Disciplines"],
                  ["engineering", "Engineering & AI"],
                  ["leadership", "HR & Product"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setRoleTrack(id as typeof roleTrack)}
                    className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                      roleTrack === id ? "accent-pill" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-lg border border-white/[0.1] bg-inset p-1 text-xs">
                {(["all", "female", "male"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGenderFilter(g)}
                    className={`rounded-md px-3 py-1.5 capitalize font-semibold transition-colors ${
                      genderFilter === g ? "accent-pill" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {g === "all" ? `All (${interviewers.length || 12})` : `${g}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredInterviewers.map((person, idx) => (
              <motion.div
                key={person.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                whileHover={{ y: -4 }}
                className="studio-surface rounded-2xl overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  <div className="relative aspect-video bg-inset overflow-hidden border-b border-white/[0.08]">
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
                      <div className="flex h-full items-center justify-center text-sm text-slate-300">
                        <Video className="h-5 w-5 mr-2 accent-text" />
                        Live WebRTC Video Ready
                      </div>
                    )}
                    <span className="absolute top-3 left-3 rounded bg-black/75 px-2.5 py-0.5 text-[10px] font-semibold accent-text border border-white/10">
                      AI-Generated
                    </span>
                    <span className="absolute top-3 right-3 rounded bg-black/65 px-2 py-0.5 font-mono text-[10px] text-slate-200 capitalize">
                      {person.gender_presentation}
                    </span>
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-bold text-white">{person.name}</h3>
                        <p className="text-xs font-semibold accent-text">{person.role_title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          speakAsInterviewer(
                            `Welcome. I am ${person.name.replace(" (AI)", "")}, your AI-generated ${person.role_title}. Let us begin your session.`,
                            {
                              gender: person.gender_presentation,
                              slug: person.slug,
                              accent: person.accent,
                              onStart: () => setSpeakingHost(person.slug),
                              onEnd: () => setSpeakingHost(null),
                            }
                          );
                        }}
                        className={`rounded-lg border px-2 py-1 text-[10px] font-semibold inline-flex items-center gap-1 transition ${
                          speakingHost === person.slug
                            ? "accent-pill"
                            : "border-white/[0.1] bg-inset text-slate-300 hover:border-amber-400/40"
                        }`}
                      >
                        <Volume2 className="h-3 w-3" />
                        {speakingHost === person.slug ? "Live" : "Voice"}
                      </button>
                    </div>
                    <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">{person.bio}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
                  <span className="rounded bg-white/[0.05] border border-white/[0.08] px-2.5 py-1 text-slate-200">
                    {person.interview_style}
                  </span>
                  <span className="font-mono text-slate-400">{person.accent}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Architectural Workflow */}
      <section id="how-it-works" className="py-16 border-b border-white/[0.07] bg-inset">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
            {[
              {
                step: "01",
                badge: "from-sky-400 to-cyan-300 text-slate-950",
                title: "Ingest Resume & JD",
                desc: "Extract skills, projects, and experience from PDF/DOCX via PyMuPDF & Qdrant RAG.",
              },
              {
                step: "02",
                badge: "from-purple-400 to-fuchsia-400 text-slate-950",
                title: "Select Host & Format",
                desc: "Pick any of 14 corporate modes, 14 company templates, and your video interviewer.",
              },
              {
                step: "03",
                badge: "from-emerald-400 to-teal-300 text-slate-950",
                title: "Live WebRTC Round",
                desc: "Converse with natural VAD barge-in interruption and solve problems in Monaco Studio.",
              },
              {
                step: "04",
                badge: "from-amber-400 to-orange-400 text-slate-950",
                title: "Scorecard & Coach",
                desc: "Download transparent PDF rubric reports and generate your daily Career Coach roadmap.",
              },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className="studio-surface rounded-xl p-5"
              >
                <span className={`inline-flex items-center justify-center rounded-md bg-gradient-to-r ${item.badge} px-2 py-0.5 font-mono text-[11px] font-extrabold`}>
                  STEP {item.step}
                </span>
                <h3 className="mt-2 font-display text-base font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Bento Capabilities + Interactive Company Explorer */}
      <section id="features" className="py-20 border-b border-white/[0.07]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <motion.div
              whileHover={{ y: -3 }}
              className="lg:col-span-7 studio-surface rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-300">
                    <Video className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] text-sky-300">WEBRTC VIDEO STAGE</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Teams &amp; Meet Style Video Room
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Real-time WebRTC streaming via Tavus CVI, HeyGen LiveAvatar, and Simli with
                  camera/mic controls, screen sharing, captions, and consent-gated video replay.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 font-mono text-[11px]">
                {["Idle", "Speaking", "Listening", "Thinking", "Interrupted", "Reconnecting"].map(
                  (st) => (
                    <span
                      key={st}
                      className="rounded border border-white/[0.1] bg-inset px-2.5 py-1 text-slate-200"
                    >
                      {st}
                    </span>
                  )
                )}
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              className="lg:col-span-5 studio-surface rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15 border border-purple-400/30 text-purple-300">
                    <Globe className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] text-purple-300">VAD + MULTILINGUAL</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Natural Barge-In &amp; 3 UI Languages
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Interrupt the interviewer mid-sentence naturally via Web Audio VAD. Switch the UI
                  and sessions across English, Tamil, and Hindi.
                </p>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-2 text-center font-mono text-xs">
                {["English", "தமிழ்", "हिन्दी"].map((lang) => (
                  <div
                    key={lang}
                    className="rounded-lg border border-white/[0.1] bg-inset py-2 text-slate-200"
                  >
                    {lang}
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              className="lg:col-span-5 studio-surface rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
                    <Users className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] text-amber-300">4-AGENT PANEL</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Coordinated Corporate Panel
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  HR Manager, Technical Lead, Senior Engineer, and Hiring Manager coordinate via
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
                    className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-inset px-3 py-1.5"
                  >
                    <Check className="h-3.5 w-3.5 accent-text shrink-0" />
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              className="lg:col-span-7 studio-surface rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                    <Code2 className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[11px] text-emerald-300">ISOLATED SANDBOX</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  Monaco Live Coding Studio &amp; Complexity Review
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Code in Python, JavaScript, Java, C++, and SQL with automated test cases and AI
                  time/space complexity review—running inside an isolated execution microservice.
                </p>
              </div>
              <div className="mt-5 rounded-xl border border-white/[0.08] bg-inset p-3.5 font-mono text-[11px]">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="flex items-center gap-1.5 accent-text">
                    <Terminal className="h-3.5 w-3.5" />
                    isolated-sandbox :8090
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
            </motion.div>
          </div>

          {/* Interactive Company Readiness Explorer */}
          <div className="studio-surface-accent rounded-2xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest accent-text">
                  Interactive Company Simulator
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  Click Any Company to Inspect Its Interview Focus
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {COMPANY_DETAILS.map((c, idx) => (
                  <button
                    key={c.name}
                    onClick={() => setSelectedCompany(idx)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selectedCompany === idx
                        ? "btn-executive"
                        : "border border-white/[0.1] bg-inset text-slate-300 hover:text-white"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center border-t border-white/[0.08] pt-5">
              <div className="md:col-span-7 space-y-2">
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 accent-text" />
                  <span className="font-display text-lg font-bold text-white">{company.name}</span>
                  <span className="text-xs text-slate-400">• {company.style}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {company.focus.map((f) => (
                    <span key={f} className="rounded-md accent-pill px-2.5 py-1 text-xs font-medium">
                      {f}
                    </span>
                  ))}
                </div>
              </div>
              <div className="md:col-span-5 flex md:justify-end">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.15] bg-inset px-4 py-2.5 text-xs font-semibold text-white hover:border-white/30"
                >
                  Practice {company.name} Template
                  <ArrowRight className="h-3.5 w-3.5 accent-text" />
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-white/[0.07] pt-4">
              {INTERVIEW_TYPES.map((mode) => (
                <span
                  key={mode}
                  className="rounded border border-white/[0.08] bg-inset px-2.5 py-1 text-[11px] text-slate-300"
                >
                  {mode}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Resume Intelligence + Interactive Rubric Simulator */}
      <section className="py-20 border-b border-white/[0.07] bg-inset">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest accent-text">
                Resume Intelligence + Qdrant RAG
              </p>
              <h2 className="font-display text-3xl font-bold text-white">
                Questions Grounded in Your Projects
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
                      ? "btn-executive"
                      : "border border-white/[0.12] bg-canvas text-slate-200"
                  }`}
                >
                  Cross-Questioning Trace
                </button>
                <button
                  onClick={() => setIntelTab("match")}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                    intelTab === "match"
                      ? "btn-executive"
                      : "border border-white/[0.12] bg-canvas text-slate-200"
                  }`}
                >
                  JD Skill Gap Match
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 studio-surface rounded-2xl p-6">
              {intelTab === "probe" ? (
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 font-mono text-[11px] text-slate-400">
                    <span>ADAPTIVE CROSS-QUESTIONING TRACE</span>
                    <span className="text-emerald-400">CONTEXT GROUNDED</span>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-inset p-3">
                    <span className="font-mono text-[10px] text-emerald-300">CANDIDATE</span>
                    <p className="mt-1 text-slate-200">&ldquo;I developed an AI-powered firewall.&rdquo;</p>
                  </div>
                  <div className="rounded-lg accent-pill p-3">
                    <span className="font-mono text-[10px]">AI FOLLOW-UP 1</span>
                    <p className="mt-1 text-white">
                      &ldquo;How does your firewall detect semantic prompt attacks?&rdquo;
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-inset p-3">
                    <span className="font-mono text-[10px] text-emerald-300">CANDIDATE</span>
                    <p className="mt-1 text-slate-200">&ldquo;It uses TF-IDF similarity.&rdquo;</p>
                  </div>
                  <div className="rounded-lg accent-pill p-3">
                    <span className="font-mono text-[10px]">AI FOLLOW-UP 2</span>
                    <p className="mt-1 text-white">
                      &ldquo;Why choose TF-IDF over transformer sentence embeddings, and what are its
                      limitations?&rdquo;
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                    <span className="font-semibold text-white flex items-center gap-2">
                      <FileSearch className="h-4 w-4 accent-text" />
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
                            className="rounded border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 font-mono text-xs text-emerald-300"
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
                          className="rounded accent-pill px-2.5 py-1 font-mono text-xs"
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

          {/* Interactive Rubric Simulator */}
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 studio-surface rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 accent-text" />
                  <span className="text-sm font-semibold text-white">Interactive Rubric Preview</span>
                </div>
                <span className="font-mono text-xl font-bold accent-text">{rubric.overall} / 100</span>
              </div>

              <div className="flex gap-1.5 mb-5">
                {(Object.keys(RUBRIC_TRACKS) as Array<keyof typeof RUBRIC_TRACKS>).map((k) => (
                  <button
                    key={k}
                    onClick={() => setRubricTrack(k)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      rubricTrack === k
                        ? "accent-pill"
                        : "border border-white/[0.08] bg-inset text-slate-400 hover:text-white"
                    }`}
                  >
                    {RUBRIC_TRACKS[k].label}
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                {rubric.scores.map(([label, score]) => (
                  <div key={String(label)}>
                    <div className="flex justify-between text-xs text-slate-200 mb-1.5">
                      <span>{label}</span>
                      <span className="font-mono">{score}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-inset overflow-hidden">
                      <motion.div
                        animate={{ width: `${score}%` }}
                        transition={{ duration: 0.45 }}
                        className="h-full rounded-full"
                        style={{
                          background:
                            "linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest accent-text">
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
              <span className="rounded accent-pill px-2.5 py-1 font-mono text-[11px]">
                Clearly identified sample content
              </span>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {SAMPLE_TESTIMONIALS.map((item) => (
                <div
                  key={item.name}
                  className="studio-surface rounded-2xl p-5 flex flex-col justify-between"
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

      {/* 6. Free Launch Access Pricing */}
      <section id="pricing" className="py-20 border-b border-white/[0.07]">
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
                className={`rounded-2xl p-6 flex flex-col justify-between ${
                  plan.highlight ? "studio-surface-accent" : "studio-surface"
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
                  <p className="mt-3 font-display text-3xl font-extrabold accent-text">
                    {plan.price}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300">{plan.desc}</p>
                  <ul className="mt-5 space-y-2.5 text-xs text-slate-200">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 accent-text shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/register"
                  className={`mt-7 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-all ${
                    plan.highlight
                      ? "btn-executive"
                      : "border border-white/[0.12] bg-inset text-slate-200 hover:border-white/25"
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

      {/* 7. FAQ */}
      <section id="faq" className="py-20 border-b border-white/[0.07] bg-inset">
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
                      className={`h-4 w-4 accent-text transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/[0.08] px-6 py-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="bg-canvas py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/interviewx-icon.svg"
              alt="InterviewX AI"
              className="h-10 w-10 rounded-xl object-cover ring-1 ring-sky-400/40 shadow-[0_0_18px_rgba(56,189,248,0.3)]"
            />
            <div>
              <span className="font-display font-extrabold text-sm text-white">
                InterviewX <span className="hero-gradient-text">AI</span>
              </span>
              <p className="text-[11px] text-slate-400">
                Face the Interview. Master the Experience. Get Hired.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs text-slate-300">
            <Link to="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-white transition-colors">
              Create Account
            </Link>
            <span className="font-mono text-[11px] accent-text">
              AI-Generated Interviewers Disclosed
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
