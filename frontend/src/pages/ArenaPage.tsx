import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Copy,
  Flame,
  Mic,
  MicOff,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  Zap,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { api } from "../services/api";

interface DrillQuestion {
  topic: string;
  difficulty: string;
  question: string;
  target_signals: string[];
  time_limit_seconds: number;
}

interface DrillEvaluation {
  score: number;
  strengths: string[];
  missing_signals: string[];
  executive_rewrite: string;
  delivery_tip: string;
}

interface StarStory {
  id: string;
  title: string;
  competency: string;
  situation: string;
  task: string;
  action: string;
  result: string;
  hook_line?: string;
  polished_pitch?: string;
  created_at: string;
}

interface BrowserSpeechRec {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const DRILL_TOPICS = [
  "System Design",
  "Python & APIs",
  "AI, ML & RAG",
  "SQL & Indexing",
  "Cloud & Security",
  "Leadership & STAR",
];

const COMPETENCIES = [
  "Ownership & Impact",
  "Conflict Resolution",
  "Production Incident",
  "Ambiguity & Trade-Offs",
  "Mentorship & Leadership",
];

export function ArenaPage() {
  const qc = useQueryClient();
  const [activeMode, setActiveMode] = useState<"drill" | "star">("drill");

  // Rapid-Fire Drill State
  const [topic, setTopic] = useState("System Design");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");
  const [company, setCompany] = useState("Microsoft");
  const [drill, setDrill] = useState<DrillQuestion | null>(null);
  const [answer, setAnswer] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [evaluation, setEvaluation] = useState<DrillEvaluation | null>(null);
  const [drillError, setDrillError] = useState("");
  const recRef = useRef<BrowserSpeechRec | null>(null);

  // STAR Story Bank State
  const [storyTitle, setStoryTitle] = useState("");
  const [competency, setCompetency] = useState(COMPETENCIES[0]);
  const [situation, setSituation] = useState("");
  const [task, setTask] = useState("");
  const [action, setAction] = useState("");
  const [result, setResult] = useState("");
  const [polishWithAi, setPolishWithAi] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: storiesData } = useQuery<{ stories: StarStory[] }>({
    queryKey: ["star-stories"],
    queryFn: async () => (await api.get("/coach/star-stories")).data,
  });

  useEffect(() => {
    if (!timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const stopMic = () => {
    if (recRef.current) {
      recRef.current.stop();
      recRef.current = null;
    }
    setMicActive(false);
  };

  useEffect(() => () => stopMic(), []);

  const toggleMic = () => {
    if (micActive) {
      stopMic();
      return;
    }
    const SpeechRecCtor =
      (window as unknown as { SpeechRecognition?: new () => BrowserSpeechRec; webkitSpeechRecognition?: new () => BrowserSpeechRec })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => BrowserSpeechRec }).webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      setDrillError("Voice dictation requires Chromium/Edge SpeechRecognition; type your answer below.");
      return;
    }
    const rec = new SpeechRecCtor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (ev) => {
      const idx = ev.results.length - 1;
      const chunk = ev.results[idx]?.[0]?.transcript?.trim();
      if (chunk) {
        setAnswer((prev) => (prev ? `${prev} ${chunk}` : chunk));
      }
    };
    rec.onerror = () => setMicActive(false);
    rec.onend = () => setMicActive(false);
    rec.start();
    recRef.current = rec;
    setMicActive(true);
    setDrillError("");
  };

  const generateDrillMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<DrillQuestion>("/coach/drill/question", {
        topic,
        difficulty,
        company,
      });
      return data;
    },
    onSuccess: (data) => {
      setDrill(data);
      setEvaluation(null);
      setAnswer("");
      setDrillError("");
      setSecondsLeft(data.time_limit_seconds || 60);
      setTimerRunning(true);
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setDrillError(detail ?? "Failed to generate pressure drill prompt.");
    },
  });

  const evaluateDrillMutation = useMutation({
    mutationFn: async () => {
      if (!drill) throw new Error("No active drill prompt.");
      const elapsed = Math.max(1, (drill.time_limit_seconds || 60) - secondsLeft);
      const { data } = await api.post<DrillEvaluation>("/coach/drill/evaluate", {
        topic: drill.topic,
        question: drill.question,
        answer,
        elapsed_seconds: elapsed,
      });
      return data;
    },
    onSuccess: (data) => {
      setTimerRunning(false);
      stopMic();
      setEvaluation(data);
    },
    onError: (err: unknown) => {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setDrillError(detail ?? "Could not evaluate response.");
    },
  });

  const createStoryMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ stories: StarStory[] }>("/coach/star-stories", {
        title: storyTitle,
        competency,
        situation,
        task,
        action,
        result,
        polish_with_ai: polishWithAi,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["star-stories"] });
      setStoryTitle("");
      setSituation("");
      setTask("");
      setAction("");
      setResult("");
    },
  });

  const deleteStoryMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/coach/star-stories/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["star-stories"] }),
  });

  const speakPitch = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  };

  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;
  const totalSec = drill?.time_limit_seconds || 60;
  const progressPct = Math.min(100, Math.max(0, (secondsLeft / totalSec) * 100));
  const strokeDash = 2 * Math.PI * 36;
  const strokeOffset = strokeDash - (progressPct / 100) * strokeDash;

  return (
    <div className="min-h-screen bg-canvas text-[#FAF8F5]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Studio Header */}
        <div className="studio-surface-accent rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest accent-text">
              Creative Practice Studio
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FAF8F5]">
              AI Readiness Arena &amp; STAR Story Bank
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300">
              Train under a live 60-second clock with instant Executive Rewrites, or craft AI-polished
              STAR pitches for behavioral rounds.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-white/[0.12] bg-inset p-1 text-xs">
            <button
              onClick={() => setActiveMode("drill")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 font-semibold transition-colors ${
                activeMode === "drill" ? "btn-executive" : "text-slate-300 hover:text-white"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              60s Pressure Drill
            </button>
            <button
              onClick={() => setActiveMode("star")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 font-semibold transition-colors ${
                activeMode === "star" ? "btn-executive" : "text-slate-300 hover:text-white"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              STAR Story Bank ({storiesData?.stories.length ?? 0})
            </button>
          </div>
        </div>

        {activeMode === "drill" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Config & Prompt */}
            <div className="lg:col-span-5 space-y-5">
              <div className="glass-card p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-[#FAF8F5] flex items-center gap-2">
                  <Flame className="h-4 w-4 accent-text" />
                  Configure Rapid-Fire Round
                </h2>

                <div>
                  <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                    Focus Track
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {DRILL_TOPICS.map((t) => (
                      <button
                        key={t}
                        onClick={() => setTopic(t)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                          topic === t
                            ? "accent-pill font-semibold"
                            : "border border-white/[0.08] bg-inset text-slate-300 hover:border-white/25"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Difficulty
                    </span>
                    <select
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                      className="w-full rounded-xl border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5]"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                      Company Flavor
                    </span>
                    <select
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5]"
                    >
                      <option value="Google">Google</option>
                      <option value="Microsoft">Microsoft</option>
                      <option value="Amazon">Amazon</option>
                      <option value="JPMorgan Chase">JPMorgan Chase</option>
                      <option value="Deloitte">Deloitte</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={() => generateDrillMutation.mutate()}
                  disabled={generateDrillMutation.isPending}
                  className="btn-executive w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm disabled:opacity-60"
                >
                  <Play className="h-4 w-4" />
                  {generateDrillMutation.isPending
                    ? "Generating Prompt..."
                    : drill
                    ? "New Rapid-Fire Prompt"
                    : "Launch 60s Pressure Prompt"}
                </button>
              </div>

              {/* Countdown Ring + Signals */}
              <div className="glass-card p-6 flex items-center gap-5">
                <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
                  <svg className="h-24 w-24 -rotate-90" viewBox="0 0 84 84">
                    <circle
                      cx="42"
                      cy="42"
                      r="36"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="6"
                      fill="none"
                    />
                    <circle
                      cx="42"
                      cy="42"
                      r="36"
                      stroke={secondsLeft <= 12 ? "#F87171" : "var(--accent-primary)"}
                      strokeWidth="6"
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={strokeDash}
                      strokeDashoffset={strokeOffset}
                      className="transition-all duration-700"
                    />
                  </svg>
                  <span
                    className={`absolute font-mono text-xl font-bold ${
                      secondsLeft <= 12 ? "text-red-400" : "text-[#FAF8F5]"
                    }`}
                  >
                    {secondsLeft}s
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-semibold text-[#FAF8F5]">
                    {timerRunning ? "Clock Active — Deliver Crisply" : "Timer Ready"}
                  </p>
                  <p className="text-slate-400 leading-relaxed">
                    Aim for 75–130 words (3–5 clear sentences) covering core trade-offs and
                    quantifiable impact.
                  </p>
                  <div className="flex items-center gap-3 pt-1">
                    <span className="font-mono text-[11px] accent-text">{wordCount} words</span>
                    {drill && (
                      <button
                        onClick={() => {
                          setSecondsLeft(totalSec);
                          setTimerRunning(true);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset Clock
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Question, Response & Executive Rewrite */}
            <div className="lg:col-span-7 space-y-5">
              {drillError && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                  {drillError}
                </div>
              )}

              <div className="glass-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="accent-pill rounded-full px-3 py-1 text-[11px] font-semibold">
                    {drill ? `${drill.topic} • ${drill.difficulty}` : "Awaiting Prompt"}
                  </span>
                  {drill && (
                    <button
                      onClick={() => speakPitch(drill.question)}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
                    >
                      <Volume2 className="h-3.5 w-3.5 accent-text" />
                      Read Aloud
                    </button>
                  )}
                </div>

                <p className="font-display text-lg font-semibold text-[#FAF8F5] leading-snug">
                  {drill?.question ??
                    "Select a focus track and click 'Launch 60s Pressure Prompt' to begin."}
                </p>

                {drill?.target_signals && drill.target_signals.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] text-slate-400">Signals Expected:</span>
                    {drill.target_signals.map((sig) => (
                      <span
                        key={sig}
                        className="rounded-md border border-white/[0.08] bg-inset px-2 py-0.5 text-[11px] text-slate-300"
                      >
                        {sig}
                      </span>
                    ))}
                  </div>
                )}

                <textarea
                  rows={5}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Speak with the mic button or type your crisp 60-second answer here..."
                  className="w-full rounded-xl border border-white/[0.12] bg-inset p-4 text-sm text-[#FAF8F5] placeholder-slate-500 focus:border-amber-400/50 focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={toggleMic}
                    className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                      micActive
                        ? "border-red-500/40 bg-red-500/15 text-red-300"
                        : "border-white/[0.12] bg-inset text-slate-200 hover:border-amber-400/40"
                    }`}
                  >
                    {micActive ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 accent-text" />}
                    {micActive ? "Stop Voice Dictation" : "Dictate Answer"}
                  </button>

                  <button
                    onClick={() => evaluateDrillMutation.mutate()}
                    disabled={!drill || answer.trim().length < 8 || evaluateDrillMutation.isPending}
                    className="btn-executive inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    {evaluateDrillMutation.isPending
                      ? "Scoring & Crafting Rewrite..."
                      : "Score & Generate Executive Rewrite"}
                  </button>
                </div>
              </div>

              {evaluation && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="studio-surface-accent rounded-2xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                    <div className="flex items-center gap-2">
                      <Award className="h-5 w-5 accent-text" />
                      <h3 className="font-display text-base font-bold text-[#FAF8F5]">
                        Instant Calibration &amp; Executive Rewrite
                      </h3>
                    </div>
                    <span className="font-mono text-2xl font-extrabold text-emerald-400">
                      {evaluation.score}/100
                    </span>
                  </div>

                  <div className="rounded-xl border border-amber-400/25 bg-inset p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-wider accent-text">
                        Top-1% Executive Rewrite
                      </span>
                      <button
                        onClick={() => speakPitch(evaluation.executive_rewrite)}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                      >
                        <Volume2 className="h-3.5 w-3.5 accent-text" />
                        Listen
                      </button>
                    </div>
                    <p className="text-sm text-[#FAF8F5] leading-relaxed">
                      {evaluation.executive_rewrite}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl border border-white/[0.08] bg-inset p-3.5">
                      <p className="font-semibold text-emerald-400 mb-1.5">What Worked</p>
                      <ul className="space-y-1 text-slate-300">
                        {evaluation.strengths.map((s) => (
                          <li key={s} className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-inset p-3.5">
                      <p className="font-semibold text-amber-300 mb-1.5">Missing Signals</p>
                      <ul className="space-y-1 text-slate-300">
                        {evaluation.missing_signals.map((m) => (
                          <li key={m}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300">
                    <span className="font-semibold accent-text">Delivery Coach Tip: </span>
                    {evaluation.delivery_tip}
                  </p>
                </motion.div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* STAR Story Builder Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createStoryMutation.mutate();
              }}
              className="lg:col-span-5 glass-card p-6 space-y-3.5 h-fit"
            >
              <h2 className="font-display text-base font-bold text-[#FAF8F5] flex items-center gap-2">
                <Plus className="h-4 w-4 accent-text" />
                Craft Reusable STAR Story
              </h2>
              <input
                required
                minLength={3}
                value={storyTitle}
                onChange={(e) => setStoryTitle(e.target.value)}
                placeholder="Story Title (e.g., Cut Redis p99 Latency by 48%)"
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-xs text-[#FAF8F5]"
              />
              <select
                value={competency}
                onChange={(e) => setCompetency(e.target.value)}
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-xs text-[#FAF8F5]"
              >
                {COMPETENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <textarea
                required
                minLength={5}
                rows={2}
                value={situation}
                onChange={(e) => setSituation(e.target.value)}
                placeholder="Situation: Context, team size, stakes..."
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5]"
              />
              <textarea
                required
                minLength={5}
                rows={2}
                value={task}
                onChange={(e) => setTask(e.target.value)}
                placeholder="Task: Your specific responsibility..."
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5]"
              />
              <textarea
                required
                minLength={5}
                rows={3}
                value={action}
                onChange={(e) => setAction(e.target.value)}
                placeholder="Action: Key technical/leadership steps you personally drove..."
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5]"
              />
              <textarea
                required
                minLength={5}
                rows={2}
                value={result}
                onChange={(e) => setResult(e.target.value)}
                placeholder="Result: Quantified metrics, customer impact, lesson..."
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3 py-2 text-xs text-[#FAF8F5]"
              />
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={polishWithAi}
                  onChange={(e) => setPolishWithAi(e.target.checked)}
                  className="rounded border-white/[0.15] bg-inset accent-amber-500"
                />
                Polish into a 45-second Executive Pitch with AI
              </label>
              <button
                type="submit"
                disabled={createStoryMutation.isPending}
                className="btn-executive w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {createStoryMutation.isPending ? "Polishing & Saving..." : "Save to STAR Bank"}
              </button>
            </form>

            {/* Saved Stories List */}
            <div className="lg:col-span-7 space-y-4">
              {storiesData?.stories && storiesData.stories.length > 0 ? (
                storiesData.stories.map((story) => (
                  <div key={story.id} className="glass-card p-6 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="accent-pill rounded-full px-2.5 py-0.5 text-[10px] font-semibold">
                          {story.competency}
                        </span>
                        <h3 className="mt-2 font-display text-base font-bold text-[#FAF8F5]">
                          {story.title}
                        </h3>
                        {story.hook_line && (
                          <p className="mt-1 text-xs italic accent-text">“{story.hook_line}”</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {story.polished_pitch && (
                          <>
                            <button
                              onClick={() => speakPitch(story.polished_pitch || "")}
                              className="rounded-lg border border-white/[0.12] bg-inset px-2.5 py-1.5 text-[11px] text-slate-200 hover:border-amber-400/40 inline-flex items-center gap-1"
                            >
                              <Volume2 className="h-3.5 w-3.5 accent-text" />
                              Hear Pitch
                            </button>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(story.polished_pitch || "");
                                setCopiedId(story.id);
                                setTimeout(() => setCopiedId(null), 1500);
                              }}
                              className="rounded-lg border border-white/[0.12] bg-inset px-2.5 py-1.5 text-[11px] text-slate-200 hover:border-amber-400/40 inline-flex items-center gap-1"
                            >
                              <Copy className="h-3.5 w-3.5 accent-text" />
                              {copiedId === story.id ? "Copied" : "Copy"}
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => deleteStoryMutation.mutate(story.id)}
                          className="rounded-lg border border-red-500/30 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                          title="Delete Story"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {story.polished_pitch && (
                      <div className="rounded-xl border border-amber-400/20 bg-inset p-3.5 text-xs text-[#FAF8F5] leading-relaxed">
                        <span className="font-mono text-[10px] uppercase tracking-wider accent-text block mb-1">
                          AI-Polished 45s Executive Pitch
                        </span>
                        {story.polished_pitch}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2.5 text-[11px] text-slate-300">
                      <div className="rounded-lg bg-inset/70 border border-white/[0.06] p-2.5">
                        <strong className="text-[#FAF8F5]">S:</strong> {story.situation}
                      </div>
                      <div className="rounded-lg bg-inset/70 border border-white/[0.06] p-2.5">
                        <strong className="text-[#FAF8F5]">T:</strong> {story.task}
                      </div>
                      <div className="rounded-lg bg-inset/70 border border-white/[0.06] p-2.5">
                        <strong className="text-[#FAF8F5]">A:</strong> {story.action}
                      </div>
                      <div className="rounded-lg bg-inset/70 border border-white/[0.06] p-2.5">
                        <strong className="text-[#FAF8F5]">R:</strong> {story.result}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="glass-card p-10 text-center space-y-2">
                  <BookOpen className="h-8 w-8 accent-text mx-auto" />
                  <p className="font-display text-base font-semibold text-[#FAF8F5]">
                    Your STAR Story Bank is Empty
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Draft 3–5 signature project or leadership stories here and polish them into crisp
                    45-second narratives you can recall effortlessly during behavioral rounds.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
