import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock,
  FileText,
  Play,
  Plus,
  Server,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  UserCheck,
  Video,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { api, resolveMediaUrl } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import type {
  Company,
  DashboardSummary,
  Interviewer,
  JobDescription,
  Resume,
  SystemProvidersStatus,
} from "../types";

export function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const photoUrl = resolveMediaUrl(user?.profile?.photo_url);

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

  return (
    <div className="min-h-screen text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 studio-surface-accent rounded-2xl p-6">
          <div className="flex items-center gap-4">
            {photoUrl && (
              <img
                src={photoUrl}
                alt={summary?.welcome_name ?? "Candidate"}
                className="h-14 w-14 shrink-0 rounded-full object-cover border-2 border-amber-400/60"
              />
            )}
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest accent-text">
                Candidate Command Center
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#FAF8F5]">
                Welcome back, {summary?.welcome_name ?? "Candidate"}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Target Role:{" "}
                <span className="accent-text font-medium">
                  {summary?.target_role || "Not configured yet"}
                </span>{" "}
                {summary?.target_company ? `• ${summary.target_company}` : ""}
                {user?.profile?.completeness_score ? (
                  <span className="ml-2 text-xs text-slate-400">
                    • Profile {user.profile.completeness_score}%
                  </span>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/arena"
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 text-xs sm:text-sm font-semibold accent-text hover:bg-amber-500/20 transition-colors"
            >
              <Zap className="h-4 w-4" />
              60s AI Arena
            </Link>
            <button
              onClick={() => setShowJdModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-xs sm:text-sm font-medium text-[#FAF8F5] hover:border-amber-400/40 transition-colors"
            >
              <Target className="h-4 w-4 accent-text" />
              Analyze Job Description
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

        {/* Provider Readiness Strip */}
        {providers && (
          <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2.5">
              <Server className="h-4 w-4 accent-text" />
              <span className="font-semibold text-[#FAF8F5]">Real-Time AI &amp; Avatar Status:</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                  providers.realtime_voice_ready
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-amber-500/15 text-amber-300"
                }`}
              >
                {providers.realtime_voice_ready
                  ? `LLM Active (${providers.active_llm_provider})`
                  : "LLM Key Unconfigured (set OPENAI_API_KEY or GEMINI_API_KEY)"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                  providers.photorealistic_avatar_ready
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-amber-500/15 text-amber-300"
                }`}
              >
                {providers.photorealistic_avatar_ready
                  ? `Photorealistic Avatar (${providers.active_avatar_provider})`
                  : "Avatar Provider Unconfigured (set TAVUS_API_KEY / LIVEAVATAR_API_KEY / SIMLI_API_KEY)"}
              </span>
            </div>
            <Link to="/settings" className="accent-text hover:underline font-medium">
              Configure Preferences
            </Link>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Interviews",
              value: isLoading ? "—" : String(summary?.total_interviews ?? 0),
              sub: `${summary?.completed_interviews ?? 0} completed`,
              icon: Briefcase,
              border: "border-t-2 border-t-amber-400/80",
              iconColor: "accent-text",
            },
            {
              label: "Average Score",
              value: isLoading ? "—" : `${summary?.average_score ?? 0}/100`,
              sub: "Transparent rubric average",
              icon: BarChart3,
              border: "border-t-2 border-t-emerald-400",
              iconColor: "text-emerald-400",
            },
            {
              label: "Technical Performance",
              value: isLoading ? "—" : `${summary?.technical_performance ?? 0}/100`,
              sub: "Architecture, DSA & stack depth",
              icon: TrendingUp,
              border: "border-t-2 border-t-amber-500/70",
              iconColor: "text-amber-300",
            },
            {
              label: "Communication Clarity",
              value: isLoading ? "—" : `${summary?.communication_performance ?? 0}/100`,
              sub: "Structure, relevance & pacing",
              icon: UserCheck,
              border: "border-t-2 border-t-stone-400/60",
              iconColor: "text-stone-200",
            },
          ].map((kpi) => (
            <motion.div
              key={kpi.label}
              whileHover={{ y: -3 }}
              className={`studio-surface rounded-2xl p-5 ${kpi.border}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">{kpi.label}</span>
                <kpi.icon className={`h-4 w-4 ${kpi.iconColor}`} />
              </div>
              <p className="mt-3 text-2xl font-bold text-[#FAF8F5] font-mono">{kpi.value}</p>
              <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
            </motion.div>
          ))}
        </div>

        {/* Photorealistic Video Interviewer Selector Strip */}
        {interviewers.length > 0 && (
          <div className="studio-surface rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest accent-text">
                  Live Photorealistic Video Roster ({interviewers.length} Corporate Hosts)
                </p>
                <h2 className="font-display text-lg font-bold text-[#FAF8F5]">
                  Choose Your AI-Generated Interviewer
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
                      rosterTrack === k ? "accent-pill" : "text-slate-400 hover:text-white"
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
                  const isHrPm = /hr|product|hiring|recruiter|manager/.test(role) && !/engineering manager/.test(role);
                  return rosterTrack === "hr_pm" ? isHrPm : !isHrPm;
                })
                .map((person) => (
                <motion.div
                  key={person.id}
                  whileHover={{ y: -4 }}
                  className="rounded-xl border border-white/[0.08] bg-inset overflow-hidden flex flex-col justify-between group hover:border-amber-400/35 transition-colors"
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
                      <span className="absolute top-2.5 right-2.5 rounded bg-black/75 border border-white/10 px-2 py-0.5 font-mono text-[10px] text-[#FAF8F5]">
                        {person.accent}
                      </span>
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-sm font-bold text-[#FAF8F5]">{person.name}</h3>
                          <p className="text-xs accent-text">{person.role_title}</p>
                        </div>
                        <button
                          type="button"
                          title="Audition Voice Greeting"
                          onClick={() => {
                            if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
                            window.speechSynthesis.cancel();
                            const u = new SpeechSynthesisUtterance(
                              `Hello, I am ${person.name.replace(" (AI)", "")}, your AI-generated ${person.role_title}. Let's walk through your architecture and leadership impact today.`
                            );
                            u.pitch = person.gender_presentation === "female" ? 1.08 : 0.92;
                            u.onend = () => setSpeakingSlug(null);
                            setSpeakingSlug(person.slug);
                            window.speechSynthesis.speak(u);
                          }}
                          className={`rounded-lg border px-2 py-1 text-[10px] font-semibold inline-flex items-center gap-1 transition ${
                            speakingSlug === person.slug
                              ? "accent-pill"
                              : "border-white/[0.1] bg-black/30 text-slate-300 hover:border-amber-400/40"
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
                      Interview with {person.name.replace(" (AI)", "")}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Middle Grid: Progress + Resume & Job Match */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Progress Graph & Recent Interviews */}
          <div className="lg:col-span-7 space-y-6">
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-semibold text-white">Interview Progress Trend</h2>
                <span className="text-xs text-slate-400">Overall vs. Technical</span>
              </div>

              {summary?.progress_series && summary.progress_series.length > 0 ? (
                <div className="flex items-end gap-3 h-44 pt-4">
                  {summary.progress_series.map((pt, i) => (
                    <div key={`${pt.label}-${i}`} className="flex-1 flex flex-col items-center gap-2">
                      <div className="w-full flex items-end justify-center gap-1 h-32">
                        <div
                          className="w-3 rounded-t"
                          style={{
                            height: `${Math.max(pt.overall, 6)}%`,
                            backgroundColor: "var(--accent-primary)",
                          }}
                          title={`Overall: ${pt.overall}`}
                        />
                        <div
                          className="w-3 rounded-t bg-emerald-500/80"
                          style={{ height: `${Math.max(pt.technical, 6)}%` }}
                          title={`Technical: ${pt.technical}`}
                        />
                      </div>
                      <span className="text-[11px] text-slate-400">{pt.label}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-inset/60 text-center p-4">
                  <BarChart3 className="h-6 w-6 text-slate-500 mb-2" />
                  <p className="text-sm text-slate-400">
                    Complete your first AI interview to populate your progress trend graph.
                  </p>
                </div>
              )}
            </div>

            <div className="glass-card p-6">
              <h2 className="text-base font-semibold text-[#FAF8F5] mb-4">Recent Interviews</h2>
              {summary?.recent_interviews && summary.recent_interviews.length > 0 ? (
                <div className="space-y-3">
                  {summary.recent_interviews.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-inset px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#FAF8F5]">{item.title}</p>
                        <p className="text-xs text-slate-400 capitalize">
                          {item.interview_mode} • {item.company_name || "General"} •{" "}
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
                          className="rounded-lg border border-white/[0.12] bg-black/30 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400/40"
                        >
                          {item.status === "completed" ? "Replay & Report" : "Rejoin"}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No interviews recorded yet.</p>
              )}
            </div>
          </div>

          {/* Right Column: Resume Status, Job Match, Weak Skills */}
          <div className="lg:col-span-5 space-y-6">
            {/* Resume Intelligence Card */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#FAF8F5] flex items-center gap-2">
                  <FileText className="h-4 w-4 accent-text" />
                  Resume Intelligence Status
                </h2>
                <label className="accent-pill cursor-pointer inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold hover:brightness-110 transition">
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
                    <span className="text-slate-300 truncate max-w-[200px]">
                      {summary.resume_status.filename}
                    </span>
                    <span className="font-mono font-semibold text-emerald-400">
                      Completeness: {summary.resume_status.completeness_score}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-inset overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${summary.resume_status.completeness_score}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {summary.resume_status.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-inset border border-white/[0.08] px-2 py-0.5 text-[11px] text-slate-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-slate-400">
                  Upload a PDF or DOCX resume to unlock personalized project cross-questioning and
                  JD skill matching.
                </p>
              )}
            </div>

            {/* Job Matching Overview */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#FAF8F5]">Job Matching Overview</h2>
                <button
                  onClick={() => setShowJdModal(true)}
                  className="text-xs accent-text hover:underline flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add JD
                </button>
              </div>
              {summary?.job_match_overview ? (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#FAF8F5]">
                      {summary.job_match_overview.title}
                    </span>
                    <span className="font-mono font-bold accent-text">
                      {summary.job_match_overview.match_score}% Match
                    </span>
                  </div>
                  {summary.job_match_overview.missing_skills.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-400 mb-1.5">Missing Skills Identified:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {summary.job_match_overview.missing_skills.map((sk) => (
                          <span
                            key={sk}
                            className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">
                  Paste a target job description to compare required competencies against your
                  resume.
                </p>
              )}
            </div>

            {/* Weak Skills & Recommended Preparation */}
            <div className="glass-card p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[#FAF8F5] flex items-center gap-2">
                  <Sparkles className="h-4 w-4 accent-text" />
                  Recommended Preparation
                </h2>
                <ul className="mt-3 space-y-2 text-xs text-slate-300">
                  {summary?.recommended_preparation.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 accent-text shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {summary?.weak_skill_areas && summary.weak_skill_areas.length > 0 && (
                <div className="pt-3 border-t border-white/[0.08]">
                  <p className="text-xs font-medium text-slate-400 mb-2">Focus Skill Areas</p>
                  <div className="flex flex-wrap gap-1.5">
                    {summary.weak_skill_areas.map((w) => (
                      <span
                        key={w}
                        className="rounded bg-red-500/10 border border-red-500/25 px-2 py-0.5 text-[11px] text-red-300"
                      >
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Upcoming Sessions */}
            <div className="glass-card p-6">
              <h2 className="text-base font-semibold text-[#FAF8F5] flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 accent-text" />
                Active &amp; Upcoming Sessions
              </h2>
              {summary?.upcoming_sessions && summary.upcoming_sessions.length > 0 ? (
                <div className="space-y-2">
                  {summary.upcoming_sessions.map((u) => (
                    <Link
                      key={u.id}
                      to={`/interview/${u.id}`}
                      className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-inset px-3 py-2 text-xs hover:border-amber-400/40"
                    >
                      <span className="font-medium text-[#FAF8F5] truncate">{u.title}</span>
                      <span className="accent-text font-semibold">Enter Room →</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No active sessions queued.</p>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Start New Interview Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl glass-card p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <h2 className="text-lg font-bold text-[#FAF8F5]">Configure Corporate AI Interview</h2>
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
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Interview Mode
                </label>
                <select
                  value={interviewMode}
                  onChange={(e) => setInterviewMode(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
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
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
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
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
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
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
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
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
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
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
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
                  className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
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
                    className="rounded border-white/[0.12] bg-inset accent-amber-500"
                  />
                  Enable Multi-Agent Panel Tiles (HR Manager + Technical Lead + Hiring Manager)
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recordingConsent}
                    onChange={(e) => setRecordingConsent(e.target.checked)}
                    className="rounded border-white/[0.12] bg-inset accent-amber-500"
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
              <h2 className="text-lg font-bold text-[#FAF8F5]">Job Description Intelligence</h2>
              <button onClick={() => setShowJdModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <input
                value={jdTitle}
                onChange={(e) => setJdTitle(e.target.value)}
                placeholder="Job Title (e.g., Backend AI Engineer)"
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
              />
              <input
                value={jdCompany}
                onChange={(e) => setJdCompany(e.target.value)}
                placeholder="Company Name (Optional)"
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
              />
              <textarea
                rows={6}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste job description responsibilities and required skills..."
                className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-sm text-[#FAF8F5] focus:border-amber-400/50 focus:outline-none"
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
