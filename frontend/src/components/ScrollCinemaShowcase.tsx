import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  FileSearch,
  Mic,
  Play,
  Sparkles,
  TrendingUp,
  Video,
  Volume2,
} from "lucide-react";
import type { Interviewer } from "../types";
import { speakAsInterviewer } from "../utils/speechVoice";

interface Props {
  interviewers: Interviewer[];
}

const SAMPLE_RESUMES = [
  {
    id: "ai",
    label: "Applied AI Engineer",
    skills: ["Python", "FastAPI", "RAG / Qdrant", "PyTorch", "Docker"],
    missing: ["Kubernetes", "vLLM Serving"],
    probe:
      "You listed RAG with Qdrant—how did you benchmark chunk overlap and prevent stale embeddings from degrading recall?",
  },
  {
    id: "fullstack",
    label: "Full-Stack Developer",
    skills: ["React 18", "TypeScript", "PostgreSQL", "Redis", "WebSockets"],
    missing: ["GraphQL Federation", "OpenTelemetry"],
    probe:
      "In your WebSocket chat engine, how do you prevent duplicate event commits during reconnect storms?",
  },
  {
    id: "data",
    label: "Data & Analytics Lead",
    skills: ["SQL", "Power BI", "Microsoft Fabric", "Python Pandas", "DAX"],
    missing: ["dbt Core", "Snowflake Streams"],
    probe:
      "Walk through how your Power BI star schema handles many-to-many cardinality without inflating KPI aggregations.",
  },
];

const MINI_CODE_LABS = [
  {
    id: "python",
    lang: "Python",
    title: "Two Sum (O(n) Hash Map)",
    code: `def two_sum(nums: list[int], target: int) -> list[int]:
    seen: dict[int, int] = {}
    for i, val in enumerate(nums):
        if target - val in seen:
            return [seen[target - val], i]
        seen[val] = i
    return []`,
    runtime: "11 ms",
    complexity: "O(n) Time · O(n) Space",
    cases: ["nums=[2,7,11,15], target=9 → [0,1]", "nums=[3,2,4], target=6 → [1,2]"],
  },
  {
    id: "sql",
    lang: "SQL",
    title: "Top 3 Salaries Per Dept",
    code: `WITH ranked AS (
  SELECT name, dept, salary,
         DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk
  FROM employees
)
SELECT name, dept, salary FROM ranked WHERE rnk <= 3;`,
    runtime: "18 ms",
    complexity: "Window Partition Scan",
    cases: ["Handles tie salaries via DENSE_RANK()", "Top 3 departments verified (4 rows)"],
  },
];

const CHAPTERS = [
  {
    step: "01",
    tag: "FROM ANXIETY TO CLARITY",
    title: "Turn Static Prep Into Real Interview Muscle Memory",
    desc: "Stop memorizing static lists. Experience realistic pacing, turn-taking, and real-time voice follow-ups modeled after Google, Microsoft, Amazon, and Deloitte panels.",
    accent: "from-sky-400 to-cyan-300",
    glow: "rgba(56, 189, 248, 0.28)",
    icon: FileSearch,
  },
  {
    step: "02",
    tag: "PHOTOREALISTIC VIDEO + BARGE-IN",
    title: "Real Human Presence With Natural Interruption",
    desc: "Switch between 12 male and female AI interviewers with distinct accents and personalities. Interrupt mid-sentence naturally via Voice Activity Detection.",
    accent: "from-purple-400 to-fuchsia-400",
    glow: "rgba(168, 85, 247, 0.28)",
    icon: Video,
  },
  {
    step: "03",
    tag: "ISOLATED MONACO SANDBOX",
    title: "Write Code, Run Test Cases & Defend Complexity",
    desc: "Solve live algorithmic and SQL challenges while the interviewer observes your code, checks edge cases in an isolated runner, and probes time-space trade-offs.",
    accent: "from-emerald-400 to-teal-300",
    glow: "rgba(16, 185, 129, 0.28)",
    icon: Code2,
  },
  {
    step: "04",
    tag: "TRANSPARENT SCORECARD & COACH",
    title: "Walk Into Your Real Interview Ready to Win",
    desc: "Receive 5-category rubric scores, downloadable PDF diagnostics, consent-based video replay, and a daily AI Career Coach roadmap focused on your exact skill gaps.",
    accent: "from-amber-400 to-orange-400",
    glow: "rgba(251, 191, 36, 0.28)",
    icon: TrendingUp,
  },
];

export function ScrollCinemaShowcase({ interviewers }: Props) {
  const [activeStage, setActiveStage] = useState(0);
  const [resumeIdx, setResumeIdx] = useState(0);
  const [hostIdx, setHostIdx] = useState(0);
  const [roomState, setRoomState] = useState<"Speaking" | "Interrupted" | "Listening">("Speaking");
  const [speakingDemo, setSpeakingDemo] = useState(false);
  const [codeLabIdx, setCodeLabIdx] = useState(0);
  const [codeRunning, setCodeRunning] = useState(false);
  const [codePassed, setCodePassed] = useState(true);

  const selectedResume = SAMPLE_RESUMES[resumeIdx];
  const stageHost = interviewers[hostIdx % Math.max(interviewers.length, 1)];
  const codeLab = MINI_CODE_LABS[codeLabIdx];

  const handleRunMiniCode = () => {
    setCodeRunning(true);
    setCodePassed(false);
    window.setTimeout(() => {
      setCodeRunning(false);
      setCodePassed(true);
    }, 550);
  };

  const handleTestVoice = () => {
    const name = stageHost?.name.replace(" (AI)", "") || "Claire Bennett";
    const role = stageHost?.role_title || "Principal Interviewer";
    setRoomState("Speaking");
    speakAsInterviewer(
      `Hello! I am ${name}, your AI-generated ${role}. Let's walk through a real architecture trade-off from your resume.`,
      {
        gender: stageHost?.gender_presentation ?? "female",
        slug: stageHost?.slug ?? "claire-bennett-hm",
        accent: stageHost?.accent ?? "British English",
        onStart: () => setSpeakingDemo(true),
        onEnd: () => {
          setSpeakingDemo(false);
          setRoomState("Listening");
        },
      }
    );
  };

  return (
    <section
      id="experience-reel"
      className="relative py-24 border-b border-white/[0.08] overflow-x-clip"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 rounded-full accent-pill px-3.5 py-1 text-[11px] font-mono uppercase tracking-widest">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Scroll Cinema
          </div>
          <h2 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold text-white leading-tight">
            Scroll Through the Full{" "}
            <span className="hero-gradient-text">Candidate Experience</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            Every chapter below syncs live with the interactive studio on the right—test resume
            matching, switch real video interviewers, trigger voice barge-in, or run live code right
            from this page.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Scroll-Synced Story Chapters */}
          <div className="lg:col-span-5 space-y-6">
            {CHAPTERS.map((ch, idx) => {
              const Icon = ch.icon;
              const isActive = activeStage === idx;
              return (
                <motion.div
                  key={ch.step}
                  viewport={{ once: false, amount: 0.55 }}
                  onViewportEnter={() => setActiveStage(idx)}
                  onClick={() => setActiveStage(idx)}
                  animate={{
                    scale: isActive ? 1.01 : 0.985,
                    opacity: isActive ? 1 : 0.62,
                  }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                  className={`cursor-pointer rounded-2xl p-6 transition-all ${
                    isActive ? "studio-surface-accent" : "studio-surface hover:opacity-90"
                  }`}
                  style={
                    isActive
                      ? { boxShadow: `0 22px 48px -18px ${ch.glow}, inset 0 1px 0 rgba(255,255,255,0.1)` }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r ${ch.accent} px-2.5 py-1 font-mono text-[10px] font-extrabold text-slate-950`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      CHAPTER {ch.step}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      {ch.tag}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-lg sm:text-xl font-bold text-white">
                    {ch.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">{ch.desc}</p>

                  <div className="mt-4 h-1 w-full rounded-full bg-inset overflow-hidden">
                    <motion.div
                      animate={{ width: isActive ? "100%" : "0%" }}
                      transition={{ duration: 0.45 }}
                      className={`h-full rounded-full bg-gradient-to-r ${ch.accent}`}
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Right: Sticky Cinema Video & Live Product Stage */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="studio-surface-accent rounded-3xl overflow-hidden">
              {/* Studio Chrome Bar */}
              <div className="flex items-center justify-between border-b border-white/[0.08] bg-inset px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 font-mono text-[11px] text-slate-300">
                    interviewx-ai · chapter-{CHAPTERS[activeStage].step}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {CHAPTERS.map((c, idx) => (
                    <button
                      key={c.step}
                      type="button"
                      onClick={() => setActiveStage(idx)}
                      className={`h-2 rounded-full transition-all ${
                        activeStage === idx
                          ? "w-7 bg-gradient-to-r from-sky-400 via-purple-400 to-amber-400"
                          : "w-2 bg-white/20 hover:bg-white/40"
                      }`}
                      aria-label={`Jump to chapter ${c.step}`}
                    />
                  ))}
                </div>
              </div>

              {/* Animated Cinema Canvas */}
              <div className="p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  {activeStage === 0 && (
                    <motion.div
                      key="stage-0"
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.98 }}
                      transition={{ duration: 0.35 }}
                      className="space-y-4"
                    >
                      <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-white/[0.1] bg-inset">
                        <img
                          src="/story/scene1.jpg"
                          alt="Candidate transforming interview stress into structured confidence"
                          className="h-full w-full object-cover animate-kenburns"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#050816] via-[#050816]/35 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
                          <div>
                            <span className="rounded-md bg-sky-500/25 border border-sky-400/40 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-200">
                              LIVE RESUME &amp; JD INTELLIGENCE
                            </span>
                            <p className="mt-1.5 font-display text-lg font-bold text-white">
                              Test Resume-to-Question Extraction Live
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/[0.08] bg-inset p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-slate-400">
                            SELECT SAMPLE CANDIDATE DOSSIER:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {SAMPLE_RESUMES.map((r, i) => (
                              <button
                                key={r.id}
                                type="button"
                                onClick={() => setResumeIdx(i)}
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                  resumeIdx === i
                                    ? "btn-executive"
                                    : "border border-white/[0.1] bg-white/[0.03] text-slate-300 hover:text-white"
                                }`}
                              >
                                {r.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {selectedResume.skills.map((s) => (
                            <span
                              key={s}
                              className="rounded-md border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] text-emerald-300"
                            >
                              ✓ {s}
                            </span>
                          ))}
                          {selectedResume.missing.map((m) => (
                            <span
                              key={m}
                              className="rounded-md border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] text-amber-300"
                            >
                              Gap: {m}
                            </span>
                          ))}
                        </div>

                        <div className="rounded-xl accent-pill p-3 text-xs text-white">
                          <span className="font-mono text-[10px] uppercase tracking-wider block opacity-80 mb-1">
                            AI Generated Cross-Question:
                          </span>
                          &ldquo;{selectedResume.probe}&rdquo;
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeStage === 1 && (
                    <motion.div
                      key="stage-1"
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.98 }}
                      transition={{ duration: 0.35 }}
                      className="space-y-4"
                    >
                      <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-white/[0.12] bg-inset">
                        {stageHost?.preview_video_url ? (
                          <video
                            key={stageHost.preview_video_url}
                            src={stageHost.preview_video_url}
                            poster={stageHost.preview_image_url ?? "/story/scene2.jpg"}
                            autoPlay
                            muted
                            loop
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src="/story/scene2.jpg"
                            alt="Photorealistic WebRTC video interviewer"
                            className="h-full w-full object-cover animate-kenburns"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#050816]/90 via-transparent to-black/30" />
                        <div className="absolute top-3 left-3 flex items-center gap-2">
                          <span className="rounded-md bg-black/75 border border-white/15 px-2.5 py-1 font-mono text-[10px] text-sky-300">
                            AI-GENERATED · WEBRTC STREAM
                          </span>
                          <span
                            className={`rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold ${
                              roomState === "Speaking"
                                ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/40"
                                : roomState === "Interrupted"
                                ? "bg-rose-500/25 text-rose-200 border border-rose-400/40"
                                : "bg-sky-500/25 text-sky-200 border border-sky-400/40"
                            }`}
                          >
                            State: {roomState}
                          </span>
                        </div>

                        <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="font-display text-lg font-bold text-white">
                              {stageHost?.name ?? "Claire Bennett (AI)"}
                            </div>
                            <div className="text-xs text-sky-300">
                              {stageHost?.role_title ?? "HR Manager"} ·{" "}
                              {stageHost?.accent ?? "British English"}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={handleTestVoice}
                              className="inline-flex items-center gap-1.5 rounded-lg btn-executive px-3 py-1.5 text-xs"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              {speakingDemo ? "Speaking..." : "Hear Host Voice"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setRoomState((s) =>
                                  s === "Speaking" ? "Interrupted" : "Listening"
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/60 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black/80"
                            >
                              <Mic className="h-3.5 w-3.5 text-rose-300" />
                              Test Barge-In
                            </button>
                          </div>
                        </div>
                      </div>

                      {interviewers.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400 mr-1">
                            SWITCH HOST LIVE:
                          </span>
                          {interviewers.slice(0, 5).map((person, idx) => (
                            <button
                              key={person.id}
                              type="button"
                              onClick={() => setHostIdx(idx)}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                                hostIdx === idx
                                  ? "accent-pill"
                                  : "border border-white/[0.1] bg-inset text-slate-300 hover:text-white"
                              }`}
                            >
                              {person.name.replace(" (AI)", "")} ({person.gender_presentation})
                            </button>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {activeStage === 2 && (
                    <motion.div
                      key="stage-2"
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.98 }}
                      transition={{ duration: 0.35 }}
                      className="space-y-4"
                    >
                      <div className="relative h-36 rounded-2xl overflow-hidden border border-white/[0.1] bg-inset">
                        <img
                          src="/story/scene3.jpg"
                          alt="Candidate coding inside InterviewX AI Monaco studio"
                          className="h-full w-full object-cover animate-kenburns"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#050816]/90 via-[#050816]/45 to-transparent" />
                        <div className="absolute inset-0 p-4 flex items-center justify-between">
                          <div>
                            <span className="rounded-md bg-emerald-500/20 border border-emerald-400/35 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                              ISOLATED EXECUTION SANDBOX :8090
                            </span>
                            <p className="mt-1.5 font-display text-lg font-bold text-white">
                              Interactive Code Execution Preview
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-white/[0.1] bg-inset p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex gap-1.5">
                            {MINI_CODE_LABS.map((lab, i) => (
                              <button
                                key={lab.id}
                                type="button"
                                onClick={() => setCodeLabIdx(i)}
                                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                                  codeLabIdx === i
                                    ? "accent-pill"
                                    : "border border-white/[0.1] bg-white/[0.03] text-slate-300"
                                }`}
                              >
                                {lab.lang} · {lab.title}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={handleRunMiniCode}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110 transition"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            {codeRunning ? "Running..." : "Run Test Cases"}
                          </button>
                        </div>

                        <pre className="rounded-xl border border-white/[0.08] bg-black/50 p-3.5 font-mono text-[11px] text-sky-100 overflow-x-auto leading-relaxed">
                          {codeLab.code}
                        </pre>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                          <div className="flex items-center gap-2 text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                              {codeRunning
                                ? "Executing inside isolated sandbox..."
                                : codePassed
                                ? `All test cases passed (${codeLab.runtime})`
                                : "Ready"}
                            </span>
                          </div>
                          <span className="text-purple-300">{codeLab.complexity}</span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeStage === 3 && (
                    <motion.div
                      key="stage-3"
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.98 }}
                      transition={{ duration: 0.35 }}
                      className="space-y-4"
                    >
                      <div className="relative aspect-[16/9] rounded-2xl overflow-hidden border border-white/[0.1] bg-inset">
                        <img
                          src="/story/scene4.jpg"
                          alt="Candidate walking into final corporate offer with confidence"
                          className="h-full w-full object-cover animate-kenburns"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#050816] via-[#050816]/30 to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-4">
                          <div>
                            <span className="rounded-md bg-amber-500/25 border border-amber-400/40 px-2.5 py-0.5 font-mono text-[10px] text-amber-200">
                              CAREER COACH &amp; PDF SCORECARD
                            </span>
                            <p className="mt-1.5 font-display text-xl font-bold text-white">
                              Readiness Score: <span className="hero-gradient-text">92 / 100</span>
                            </p>
                          </div>
                          <Link
                            to="/register"
                            className="inline-flex items-center gap-2 rounded-xl btn-executive px-4 py-2.5 text-xs"
                          >
                            Start Free Session Now
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        {[
                          ["PDF Rubric Report", "Detailed technical & STAR breakdown"],
                          ["Consent Replay", "Timestamped video & audio review"],
                          ["AI Career Coach", "Daily skill-gap study tasks"],
                        ].map(([title, sub]) => (
                          <div
                            key={title}
                            className="rounded-xl border border-white/[0.08] bg-inset p-3.5"
                          >
                            <div className="font-semibold text-white">{title}</div>
                            <div className="mt-1 text-[11px] text-slate-400">{sub}</div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
