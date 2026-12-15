import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Layers,
  LayoutDashboard,
  Play,
  Plus,
  Server,
  Settings,
  Sparkles,
  Target,
  Upload,
  Video,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import {
  type DashboardVariant,
  HexSkillRadar,
  ReadinessRing,
  WaveProgressChart,
} from "../components/DashboardCharts";
import { Navbar } from "../components/Navbar";
import { api, resolveMediaUrl } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import { speakAsInterviewer } from "../utils/speechVoice";
import type {
  Company,
  DashboardSummary,
  Interviewer,
  JobDescription,
  Resume,
  SystemProvidersStatus,
} from "../types";

const VARIANT_META: Record<
  DashboardVariant,
  { label: string; shell: string; card: string; badge: string; accentLine: string }
> = {
  hologram: {
    label: "01 Hologram Obsidian",
    shell:
      "bg-[radial-gradient(ellipse_70%_45%_at_12%_0%,rgba(56,189,248,0.18),transparent_65%),radial-gradient(ellipse_55%_45%_at_90%_10%,rgba(129,140,248,0.16),transparent_65%)]",
    card: "rounded-2xl border border-sky-400/20 bg-[#0c1226]/85 backdrop-blur-xl shadow-[0_20px_50px_-20px_rgba(56,189,248,0.28)]",
    badge: "bg-sky-500/15 border border-sky-400/35 text-sky-300",
    accentLine: "from-sky-400 via-indigo-400 to-amber-400",
  },
  emerald: {
    label: "05 Emerald Luxury",
    shell:
      "bg-[radial-gradient(ellipse_75%_50%_at_18%_0%,rgba(16,185,129,0.22),transparent_65%),radial-gradient(ellipse_55%_45%_at_88%_15%,rgba(251,191,36,0.14),transparent_65%)]",
    card: "rounded-2xl border border-emerald-400/25 bg-[#091c18]/85 backdrop-blur-xl shadow-[0_20px_50px_-20px_rgba(16,185,129,0.28)]",
    badge: "bg-emerald-500/15 border border-amber-400/35 text-amber-200",
    accentLine: "from-amber-300 via-emerald-400 to-teal-300",
  },
  cyber: {
    label: "06 Cyber Telemetry",
    shell:
      "bg-[radial-gradient(ellipse_70%_45%_at_15%_0%,rgba(34,211,238,0.16),transparent_60%),radial-gradient(ellipse_60%_45%_at_85%_15%,rgba(244,63,94,0.16),transparent_60%)]",
    card: "rounded-2xl border border-cyan-400/30 bg-[#0b0e17]/90 backdrop-blur-xl shadow-[0_18px_45px_-18px_rgba(244,63,94,0.25)]",
    badge: "bg-rose-500/15 border border-cyan-400/40 text-cyan-300",
    accentLine: "from-cyan-400 via-rose-400 to-lime-400",
  },
};

export function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const photoUrl = resolveMediaUrl(user?.profile?.photo_url);

  const [variant, setVariant] = useState<DashboardVariant>(() => {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem("interviewx_dashboard_variant");
      if (saved === "hologram" || saved === "emerald" || saved === "cyber") return saved;
    }
    return "hologram";
  });

  const switchVariant = (v: DashboardVariant) => {
    setVariant(v);
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("interviewx_dashboard_variant", v);
    }
  };

  const [showNewModal, setShowNewModal] = useState(false);
  const [showJdModal, setShowJdModal] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [rosterTrack, setRosterTrack] = useState<"all" | "engineering" | "hr_pm">("all");
  const [speakingSlug, setSpeakingSlug] = useState<string | null>(null);

  // New Interview Form State
  const [title, setTitle] = useState("Full-Stack & AI Systems Mock Interview");
  const [interviewMode, setInterviewMode] = useState("technical");
  const [difficulty, setDifficulty] = useState("intermediate");
  const [language, setLanguage] = useState("English");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [companyName, setCompanyName] = useState("Microsoft");
  const [targetRole, setTargetRole] = useState("Software Engineer");
  const [personality, setPersonality] = useState("professional");
  const [interviewerSlug, setInterviewerSlug] = useState("priya-nair-tech");
  const [recordingConsent, setRecordingConsent] = useState(false);
  const [isPanelMode, setIsPanelMode] = useState(false);

  // JD Form State
  const [jdTitle, setJdTitle] = useState("");
  const [jdCompany, setJdCompany] = useState("");
  const [jdText, setJdText] = useState("");

  const { data: summary, isLoading } = useQuery<DashboardSummary>({
    queryKey: ["dashboard-summary"],
    queryFn: async () => (await api.get("/dashboard/summary")).data,
  });

  const { data: providers } = useQuery<SystemProvidersStatus>({
    queryKey: ["system-providers"],
    queryFn: async () => (await api.get("/system/providers")).data,
  });

  const { data: interviewers = [] } = useQuery<Interviewer[]>({
    queryKey: ["interviewers"],
    queryFn: async () => (await api.get("/interviewers")).data,
  });

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["companies"],
    queryFn: async () => (await api.get("/companies")).data,
  });

  const { data: resumes = [] } = useQuery<Resume[]>({
    queryKey: ["resumes"],
    queryFn: async () => (await api.get("/resumes")).data,
  });

  const { data: jds = [] } = useQuery<JobDescription[]>({
    queryKey: ["job-descriptions"],
    queryFn: async () => (await api.get("/job-descriptions")).data,
  });

  const uploadResumeMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return (
        await api.post("/resumes/upload", form, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      ).data;
    },
    onSuccess: () => {
      setUploadError("");
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Resume upload failed.";
      setUploadError(msg);
    },
  });

  const createJdMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post("/job-descriptions", {
          title: jdTitle,
          company_name: jdCompany || undefined,
          raw_text: jdText,
        })
      ).data,
    onSuccess: () => {
      setShowJdModal(false);
      setJdTitle("");
      setJdCompany("");
      setJdText("");
      queryClient.invalidateQueries({ queryKey: ["job-descriptions"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary"] });
    },
  });

  const createInterviewMutation = useMutation({
    mutationFn: async () => {
      const activeResume = resumes.find((r) => r.is_active) ?? resumes[0];
      const latestJd = jds[0];
      const { data } = await api.post("/interviews", {
        title,
        interview_mode: interviewMode,
        difficulty,
        language,
        duration_minutes: durationMinutes,
        company_name: companyName || undefined,
        target_role: targetRole || undefined,
        personality,
        interviewer_slug: interviewerSlug,
        resume_id: activeResume?.id,
        job_description_id: latestJd?.id,
        recording_consent: recordingConsent,
        is_panel_mode: isPanelMode,
      });
      return data;
    },
    onSuccess: (session) => {
      setShowNewModal(false);
      navigate(`/interview/${session.id}`);
    },
  });

  const vm = VARIANT_META[variant];
  const readinessScore =
    summary && summary.average_score > 0
      ? summary.average_score
      : Math.max(user?.profile?.completeness_score ?? 68, summary?.resume_status.completeness_score ?? 68);

  const radarAxes = [
    { label: "Tech Depth", value: summary?.technical_performance || 74 },
    { label: "Clarity", value: summary?.communication_performance || 78 },
    { label: "Sys Design", value: Math.max(summary?.technical_performance ?? 0, 72) },
    { label: "Resume Fit", value: summary?.job_match_overview?.match_score ?? summary?.resume_status.completeness_score ?? 70 },
    { label: "Overall", value: readinessScore },
    { label: "Pace", value: Math.min(96, (summary?.completed_interviews ?? 0) * 8 + 68) },
  ];

  return (
    <div className={`min-h-screen bg-canvas text-slate-100 ${vm.shell}`}>
      <Navbar />

      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Concept 01 + 05 Left Spatial Navigation Rail */}
          <aside className={`hidden lg:flex lg:col-span-3 xl:col-span-2 flex-col justify-between p-4 sticky top-20 min-h-[calc(100vh-7rem)] ${vm.card}`}>
            <div className="space-y-6">
              <div className="flex items-center gap-2.5 px-2 pt-1">
                <img
                  src="/interviewx-icon.svg"
                  alt="InterviewX AI"
                  className="h-9 w-9 rounded-xl object-cover ring-1 ring-sky-400/40"
                />
                <div className="leading-tight">
                  <div className="font-display text-sm font-extrabold text-white">InterviewX AI</div>
                  <div className="font-mono text-[10px] text-slate-400">SPATIAL SUITE</div>
                </div>
              </div>

              <nav className="space-y-1 text-xs font-medium">
                {[
                  { to: "/dashboard", icon: LayoutDashboard, label: "Command Center", active: true },
                  { to: "/architecture", icon: Layers, label: "System Design Lab", active: false },
                  { to: "/arena", icon: Zap, label: "60s AI Arena", active: false },
                  { to: "/analytics", icon: BarChart3, label: "Analytics & PDF", active: false },
                  { to: "/coach", icon: Compass, label: "Career Coach", active: false },
                  { to: "/settings", icon: Settings, label: "Profile & Resume", active: false },
                ].map((nav) => (
                  <Link
                    key={nav.to}
                    to={nav.to}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition-all ${
                      nav.active
                        ? `${vm.badge} font-semibold`
                        : "text-slate-300 hover:text-white hover:bg-white/[0.05]"
                    }`}
                  >
                    <nav.icon className="h-4 w-4 shrink-0" />
                    <span>{nav.label}</span>
                  </Link>
                ))}
              </nav>

              <div className="rounded-xl border border-white/[0.08] bg-inset/80 p-3 space-y-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 block">
                  Dashboard Look
                </span>
                <div className="space-y-1">
                  {(Object.keys(VARIANT_META) as DashboardVariant[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => switchVariant(k)}
                      className={`w-full text-left rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        variant === k
                          ? vm.badge
                          : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                      }`}
                    >
                      {VARIANT_META[k].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Link
              to="/settings"
              className="mt-6 flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-inset p-2.5 hover:border-sky-400/40 transition"
            >
              {photoUrl ? (
                <img src={photoUrl} alt="Candidate" className="h-9 w-9 rounded-full object-cover" />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full btn-executive text-xs font-bold">
                  {(summary?.welcome_name ?? "C").slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-white">
                  {summary?.welcome_name ?? "Candidate"}
                </div>
                <div className="truncate text-[10px] font-mono text-slate-400">
                  Profile {user?.profile?.completeness_score ?? 0}% Ready
                </div>
              </div>
            </Link>
          </aside>

          {/* Main Spatial Bento Workspace */}
          <main className="lg:col-span-9 xl:col-span-10 space-y-6">
            {/* Greeting + Variant Toggle (mobile/tablet) + Primary Actions */}
            <div className={`p-6 relative overflow-hidden ${vm.card}`}>
              <div className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r ${vm.accentLine}`} />
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest ${vm.badge}`}>
                      {variant === "cyber"
                        ? "TELEMETRY // CANDIDATE HUD"
                        : variant === "emerald"
                        ? "EXECUTIVE PORTFOLIO SUITE"
                        : "HOLOGRAM COMMAND CENTER"}
                    </span>
                    {providers && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
                        <Activity className="h-3 w-3" />
                        {providers.realtime_voice_ready ? `${providers.active_llm_provider} + ${providers.active_avatar_provider} Live` : "System Ready"}
                      </span>
                    )}
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                    Welcome back, {summary?.welcome_name ?? "Candidate"}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300">
                    Target:{" "}
                    <span className="font-semibold text-white">
                      {summary?.target_role || "Software Engineer Track"}
                    </span>
                    {summary?.target_company ? ` • ${summary.target_company}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex lg:hidden items-center gap-1 rounded-xl border border-white/10 bg-inset p-1">
                    {(Object.keys(VARIANT_META) as DashboardVariant[]).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => switchVariant(k)}
                        className={`rounded-lg px-2 py-1 text-[10px] font-semibold ${
                          variant === k ? vm.badge : "text-slate-400"
                        }`}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowJdModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/[0.14] bg-inset px-4 py-2.5 text-xs font-semibold text-white hover:border-sky-400/45 transition"
                  >
                    <Target className="h-4 w-4 text-sky-400" />
                    Analyze JD
                  </button>
                  <button
                    onClick={() => setShowNewModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl btn-executive px-5 py-2.5 text-xs sm:text-sm"
                  >
                    <Play className="h-4 w-4" />
                    Start New Interview
                  </button>
                </div>
              </div>
            </div>

            {/* Concepts 01 + 05 + 06 Telemetry Hero Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Concept 01 + 05 Circular Readiness Ring + Resume Bar */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`lg:col-span-4 p-6 flex flex-col justify-between relative ${vm.card}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      AGGREGATE SCORE
                    </span>
                    <h2 className="font-display text-base font-bold text-white">
                      Readiness Gauge
                    </h2>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${vm.badge}`}>
                    {isLoading ? "..." : `${summary?.completed_interviews ?? 0} Loops`}
                  </span>
                </div>

                <div className="my-4 flex justify-center">
                  <ReadinessRing score={readinessScore} label="Readiness" variant={variant} />
                </div>

                <div className="space-y-2.5 border-t border-white/[0.08] pt-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">Resume Completeness</span>
                    <span className="font-mono font-bold text-amber-300">
                      {summary?.resume_status.completeness_score ?? 0}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-inset overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${vm.accentLine}`}
                      style={{ width: `${Math.max(summary?.resume_status.completeness_score ?? 12, 8)}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-mono">
                    <div className="rounded-lg bg-inset border border-white/[0.06] px-2.5 py-1.5">
                      <span className="text-slate-400 block text-[10px]">TECH AVG</span>
                      <span className="text-white font-bold">{summary?.technical_performance ?? 0}/100</span>
                    </div>
                    <div className="rounded-lg bg-inset border border-white/[0.06] px-2.5 py-1.5">
                      <span className="text-slate-400 block text-[10px]">COMM AVG</span>
                      <span className="text-white font-bold">{summary?.communication_performance ?? 0}/100</span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Center: Concept 01 Dual-Wave Trajectory + Sparkline Telemetry */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className={`lg:col-span-5 p-6 flex flex-col justify-between ${vm.card}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      PERFORMANCE TELEMETRY
                    </span>
                    <h2 className="font-display text-base font-bold text-white">
                      Interview Progress Curve
                    </h2>
                  </div>
                  <Link to="/analytics" className="text-xs accent-text hover:underline font-mono">
                    Full Analytics →
                  </Link>
                </div>

                <WaveProgressChart series={summary?.progress_series ?? []} variant={variant} />

                <div className="grid grid-cols-3 gap-2 pt-4 mt-2 border-t border-white/[0.08] text-xs font-mono">
                  <div className="rounded-xl bg-inset border border-white/[0.07] p-2.5">
                    <span className="text-[10px] text-slate-400 block">SESSIONS</span>
                    <span className="text-base font-bold text-white">{summary?.total_interviews ?? 0}</span>
                  </div>
                  <div className="rounded-xl bg-inset border border-white/[0.07] p-2.5">
                    <span className="text-[10px] text-slate-400 block">JD MATCH</span>
                    <span className="text-base font-bold text-emerald-300">
                      {summary?.job_match_overview?.match_score ?? 0}%
                    </span>
                  </div>
                  <div className="rounded-xl bg-inset border border-white/[0.07] p-2.5">
                    <span className="text-[10px] text-slate-400 block">ACTIVE QUEUE</span>
                    <span className="text-base font-bold text-sky-300">
                      {summary?.upcoming_sessions.length ?? 0}
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Right: Concept 06 Hexagonal Skill Radar Matrix */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className={`lg:col-span-3 p-5 flex flex-col justify-between relative ${vm.card}`}
              >
                {variant === "cyber" && (
                  <>
                    <span className="pointer-events-none absolute top-2 left-2 h-3 w-3 border-t-2 border-l-2 border-cyan-400" />
                    <span className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t-2 border-r-2 border-rose-400" />
                  </>
                )}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                      SKILL MATRIX
                    </span>
                    <h2 className="font-display text-base font-bold text-white">6-Axis Radar</h2>
                  </div>
                  <Server className="h-4 w-4 text-sky-400" />
                </div>

                <div className="my-2">
                  <HexSkillRadar axes={radarAxes} variant={variant} />
                </div>

                <div className="border-t border-white/[0.08] pt-3">
                  <span className="font-mono text-[10px] text-slate-400 block mb-1.5">
                    TOP FOCUS SIGNALS
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(summary?.weak_skill_areas?.length
                      ? summary.weak_skill_areas
                      : ["System Design", "STAR Metrics", "Latency Trade-offs"]
                    )
                      .slice(0, 3)
                      .map((w) => (
                        <span
                          key={w}
                          className="rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-200"
                        >
                          {w}
                        </span>
                      ))}
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Photorealistic Video Interviewer Launch Deck */}
            {interviewers.length > 0 && (
              <div className={`p-6 ${vm.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-widest accent-text">
                      Live Photorealistic Video Panel ({interviewers.length} Hosts)
                    </span>
                    <h2 className="font-display text-lg font-bold text-white">
                      Launch AI-Generated Corporate Interviewers
                    </h2>
                  </div>
                  <div className="inline-flex rounded-xl border border-white/[0.1] bg-inset p-1 text-xs">
                    {[
                      ["all", `All (${interviewers.length})`],
                      ["engineering", "Tech, AI & Cloud"],
                      ["hr_pm", "HR, Leadership & PM"],
                    ].map(([k, label]) => (
                      <button
                        key={k}
                        onClick={() => setRosterTrack(k as typeof rosterTrack)}
                        className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                          rosterTrack === k ? vm.badge : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {interviewers
                    .filter((person) => {
                      if (rosterTrack === "all") return true;
                      const role = `${person.role_title} ${person.specialty}`.toLowerCase();
                      const isHrPm =
                        /hr|product|hiring|recruiter|manager/.test(role) &&
                        !/engineering manager/.test(role);
                      return rosterTrack === "hr_pm" ? isHrPm : !isHrPm;
                    })
                    .map((person) => (
                      <motion.div
                        key={person.id}
                        whileHover={{ y: -4 }}
                        className="rounded-xl border border-white/[0.1] bg-inset/90 overflow-hidden flex flex-col justify-between group hover:border-sky-400/45 transition-all"
                      >
                        <div>
                          <div className="relative aspect-video bg-black overflow-hidden border-b border-white/[0.08]">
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
                              <div className="flex h-full items-center justify-center bg-inset text-xs accent-text">
                                <Video className="h-5 w-5 mr-1.5" />
                                Live WebRTC Avatar
                              </div>
                            )}
                            <span className="absolute top-2.5 left-2.5 rounded bg-black/80 border border-white/15 px-2 py-0.5 text-[10px] font-semibold accent-text backdrop-blur-sm">
                              AI-Generated
                            </span>
                            <span className="absolute top-2.5 right-2.5 rounded bg-black/75 border border-white/10 px-2 py-0.5 font-mono text-[10px] text-white">
                              {person.accent}
                            </span>
                          </div>
                          <div className="p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="font-display text-sm font-bold text-white">{person.name}</h3>
                                <p className="text-xs accent-text">{person.role_title}</p>
                              </div>
                              <button
                                type="button"
                                title="Audition Voice Greeting"
                                onClick={() => {
                                  speakAsInterviewer(
                                    `Hello, I am ${person.name.replace(" (AI)", "")}, your AI-generated ${person.role_title}. Let's walk through your architecture and leadership impact today.`,
                                    {
                                      gender: person.gender_presentation,
                                      slug: person.slug,
                                      accent: person.accent,
                                      onStart: () => setSpeakingSlug(person.slug),
                                      onEnd: () => setSpeakingSlug(null),
                                    }
                                  );
                                }}
                                className={`rounded-lg border px-2 py-1 text-[10px] font-semibold inline-flex items-center gap-1 transition ${
                                  speakingSlug === person.slug
                                    ? vm.badge
                                    : "border-white/[0.1] bg-black/30 text-slate-300 hover:border-sky-400/40"
                                }`}
                              >
                                <Volume2 className="h-3 w-3" />
                                {speakingSlug === person.slug ? "Speaking" : "Voice"}
                              </button>
                            </div>
                            <p className="mt-1.5 text-[11px] text-slate-300 line-clamp-2">
                              {person.specialty}
                            </p>
                          </div>
                        </div>
                        <div className="px-4 pb-4">
                          <button
                            onClick={() => {
                              setInterviewerSlug(person.slug);
                              setTitle(`${person.role_title} Practice Session`);
                              setShowNewModal(true);
                            }}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg btn-executive py-2 text-xs"
                          >
                            <Play className="h-3.5 w-3.5" />
                            Launch with {person.name.replace(" (AI)", "")}
                          </button>
                        </div>
                      </motion.div>
                    ))}
                </div>
              </div>
            )}

            {/* Bottom Split: Sessions Queue + Resume & JD Lab + Coach Prep */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-6">
                <div className={`p-6 ${vm.card}`}>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-white">Recent Interviews</h2>
                    <Link to="/analytics" className="text-xs accent-text hover:underline">
                      View All Reports
                    </Link>
                  </div>
                  {summary?.recent_interviews && summary.recent_interviews.length > 0 ? (
                    <div className="space-y-3">
                      {summary.recent_interviews.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-inset px-4 py-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-white">{item.title}</p>
                            <p className="text-xs text-slate-400 capitalize">
                              {item.interview_mode.replace("_", " ")} • {item.company_name || "General"} •{" "}
                              <span className="text-slate-300">{item.status}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            {item.overall_score !== null && (
                              <span className="font-mono text-sm font-bold text-emerald-400">
                                {item.overall_score}/100
                              </span>
                            )}
                            <Link
                              to={item.status === "completed" ? `/replay/${item.id}` : `/interview/${item.id}`}
                              className="rounded-lg border border-white/[0.12] bg-black/30 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/40"
                            >
                              {item.status === "completed" ? "Replay & Report" : "Rejoin"}
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">No interviews recorded yet. Launch any host above to start.</p>
                  )}
                </div>

                <div className={`p-6 ${vm.card}`}>
                  <h2 className="text-base font-bold text-white flex items-center gap-2 mb-3">
                    <Clock className="h-4 w-4 text-sky-400" />
                    Active &amp; Queued Rooms
                  </h2>
                  {summary?.upcoming_sessions && summary.upcoming_sessions.length > 0 ? (
                    <div className="space-y-2">
                      {summary.upcoming_sessions.map((u) => (
                        <Link
                          key={u.id}
                          to={`/interview/${u.id}`}
                          className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-inset px-3 py-2 text-xs hover:border-sky-400/40"
                        >
                          <span className="font-medium text-white truncate">{u.title}</span>
                          <span className="accent-text font-semibold">Enter Room →</span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No active sessions queued.</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div className={`p-6 ${vm.card}`}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <FileText className="h-4 w-4 text-sky-400" />
                      Resume Intelligence Status
                    </h2>
                    <label className={`cursor-pointer inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold hover:brightness-110 transition ${vm.badge}`}>
                      <Upload className="h-3.5 w-3.5" />
                      Upload PDF/DOCX
                      <input
                        type="file"
                        accept=".pdf,.docx"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) uploadResumeMutation.mutate(f);
                        }}
                      />
                    </label>
                  </div>

                  {uploadError && (
                    <p className="mt-3 text-xs text-red-400 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {uploadError}
                    </p>
                  )}

                  {summary?.resume_status.uploaded ? (
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300 truncate max-w-[220px]">
                          {summary.resume_status.filename}
                        </span>
                        <span className="font-mono font-semibold text-emerald-400">
                          {summary.resume_status.completeness_score}% Complete
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {summary.resume_status.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md bg-inset border border-white/[0.08] px-2 py-0.5 text-[11px] text-slate-200"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-4 text-xs text-slate-400">
                      Upload a PDF or DOCX resume to unlock project cross-questioning and JD matching.
                    </p>
                  )}
                </div>

                <div className={`p-6 space-y-4 ${vm.card}`}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-white">Job Matching &amp; AI Coach</h2>
                    <button
                      onClick={() => setShowJdModal(true)}
                      className="text-xs accent-text hover:underline flex items-center gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add JD
                    </button>
                  </div>

                  {summary?.job_match_overview ? (
                    <div className="space-y-2 border-b border-white/[0.08] pb-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-white">{summary.job_match_overview.title}</span>
                        <span className="font-mono font-bold text-emerald-300">
                          {summary.job_match_overview.match_score}% Match
                        </span>
                      </div>
                      {summary.job_match_overview.missing_skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {summary.job_match_overview.missing_skills.map((sk) => (
                            <span
                              key={sk}
                              className="rounded bg-amber-500/15 border border-amber-400/25 px-2 py-0.5 text-[11px] text-amber-200"
                            >
                              Gap: {sk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 border-b border-white/[0.08] pb-3">
                      Paste a target job description to surface skill gaps before your interview.
                    </p>
                  )}

                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      Recommended Preparation
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {summary?.recommended_preparation.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Start New Interview Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl glass-card p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <h2 className="text-lg font-bold text-white">Configure Corporate AI Interview</h2>
              <button onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Interview Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Interview Mode
                </label>
                <select
                  value={interviewMode}
                  onChange={(e) => setInterviewMode(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
                >
                  <option value="hr">HR Interview</option>
                  <option value="technical">Technical Interview</option>
                  <option value="managerial">Managerial Interview</option>
                  <option value="resume_based">Resume-Based Interview</option>
                  <option value="project_based">Project-Based Interview</option>
                  <option value="company_specific">Company-Specific Interview</option>
                  <option value="coding">Coding Interview</option>
                  <option value="system_design">System Design Interview</option>
                  <option value="stress">Stress Interview</option>
                  <option value="panel">Panel Interview</option>
                  <option value="group_discussion">Group Discussion (Multi-Peer)</option>
                  <option value="case_study">Case Study Interview</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  AI-Generated Interviewer
                </label>
                <select
                  value={interviewerSlug}
                  onChange={(e) => setInterviewerSlug(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
                >
                  {interviewers.map((i) => (
                    <option key={i.slug} value={i.slug}>
                      {i.name} — {i.role_title} ({i.gender_presentation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Company Template
                </label>
                <select
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
                >
                  <option value="">General Corporate</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name} ({c.interview_style})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Role</label>
                <input
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Interviewer Personality
                </label>
                <select
                  value={personality}
                  onChange={(e) => setPersonality(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
                >
                  <option value="friendly">Friendly</option>
                  <option value="professional">Professional</option>
                  <option value="strict">Strict</option>
                  <option value="challenging">Challenging</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
                >
                  <option value="English">English</option>
                  <option value="Tamil">Tamil</option>
                  <option value="Hindi">Hindi</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Duration (Minutes)
                </label>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div className="sm:col-span-2 space-y-2.5 pt-2">
                <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPanelMode}
                    onChange={(e) => setIsPanelMode(e.target.checked)}
                    className="rounded border-white/[0.12] bg-inset accent-sky-500"
                  />
                  Enable Multi-Agent Panel Tiles (HR Manager + Technical Lead + Hiring Manager)
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recordingConsent}
                    onChange={(e) => setRecordingConsent(e.target.checked)}
                    className="rounded border-white/[0.12] bg-inset accent-sky-500"
                  />
                  I explicitly consent to optional session recording for post-interview replay.
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-white/[0.08] pt-4">
              <button
                onClick={() => setShowNewModal(false)}
                className="rounded-xl border border-white/[0.12] px-4 py-2 text-sm text-slate-300 hover:bg-white/[0.04]"
              >
                Cancel
              </button>
              <button
                onClick={() => createInterviewMutation.mutate()}
                disabled={createInterviewMutation.isPending}
                className="btn-executive inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm"
              >
                <Play className="h-4 w-4" />
                {createInterviewMutation.isPending ? "Launching..." : "Enter Interview Room"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JD Analysis Modal */}
      {showJdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg glass-card p-6">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h2 className="text-lg font-bold text-white">Job Description Intelligence</h2>
              <button onClick={() => setShowJdModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                value={jdTitle}
                onChange={(e) => setJdTitle(e.target.value)}
                placeholder="Job Title (e.g., Backend AI Engineer)"
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
              />
              <input
                value={jdCompany}
                onChange={(e) => setJdCompany(e.target.value)}
                placeholder="Company Name (Optional)"
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
              />
              <textarea
                rows={6}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste job description responsibilities and required skills..."
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-white focus:border-sky-400/50 focus:outline-none"
              />
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setShowJdModal(false)}
                className="rounded-xl border border-white/[0.12] px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={() => createJdMutation.mutate()}
                disabled={createJdMutation.isPending || jdText.length < 20 || !jdTitle}
                className="btn-executive rounded-xl px-4 py-2 text-sm disabled:opacity-50"
              >
                {createJdMutation.isPending ? "Analyzing..." : "Analyze & Match"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
