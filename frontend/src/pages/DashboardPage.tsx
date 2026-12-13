import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
  X,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { api } from "../services/api";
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

  const [showNewModal, setShowNewModal] = useState(false);
  const [showJdModal, setShowJdModal] = useState(false);
  const [uploadError, setUploadError] = useState("");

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
    <div className="min-h-screen bg-[#060911] text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 studio-surface rounded-xl p-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-blue-400">
              Candidate Command Center
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              Welcome back, {summary?.welcome_name ?? "Candidate"}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Target Role:{" "}
              <span className="text-slate-200 font-medium">
                {summary?.target_role || "Not configured yet"}
              </span>{" "}
              {summary?.target_company ? `• ${summary.target_company}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowJdModal(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.03] px-4 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:bg-white/[0.07] transition-colors"
            >
              <Target className="h-4 w-4 text-blue-400" />
              Analyze Job Description
            </button>
            <button
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2 text-xs sm:text-sm font-semibold text-[#060911] hover:bg-slate-200 transition-colors"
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
              <Server className="h-4 w-4 text-brand-400" />
              <span className="font-semibold text-white">Real-Time AI &amp; Avatar Status:</span>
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
            <Link to="/settings" className="text-brand-400 hover:underline font-medium">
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
            },
            {
              label: "Average Score",
              value: isLoading ? "—" : `${summary?.average_score ?? 0}/100`,
              sub: "Transparent rubric average",
              icon: BarChart3,
            },
            {
              label: "Technical Performance",
              value: isLoading ? "—" : `${summary?.technical_performance ?? 0}/100`,
              sub: "Architecture, DSA & stack depth",
              icon: TrendingUp,
            },
            {
              label: "Communication Clarity",
              value: isLoading ? "—" : `${summary?.communication_performance ?? 0}/100`,
              sub: "Structure, relevance & pacing",
              icon: UserCheck,
            },
          ].map((kpi) => (
            <div key={kpi.label} className="glass-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
                <kpi.icon className="h-4 w-4 text-brand-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white font-mono">{kpi.value}</p>
              <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
            </div>
          ))}
        </div>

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
                          className="w-3 rounded-t bg-brand-500"
                          style={{ height: `${Math.max(pt.overall, 6)}%` }}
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
                <div className="flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 text-center p-4">
                  <BarChart3 className="h-6 w-6 text-slate-600 mb-2" />
                  <p className="text-sm text-slate-400">
                    Complete your first AI interview to populate your progress trend graph.
                  </p>
                </div>
              )}
            </div>

            <div className="glass-card p-6">
              <h2 className="text-base font-semibold text-white mb-4">Recent Interviews</h2>
              {summary?.recent_interviews && summary.recent_interviews.length > 0 ? (
                <div className="space-y-3">
                  {summary.recent_interviews.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-navy-900/70 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{item.title}</p>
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
                          className="rounded-lg border border-slate-700 bg-navy-850 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-navy-800"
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
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <FileText className="h-4 w-4 text-brand-400" />
                  Resume Intelligence Status
                </h2>
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-brand-500/15 border border-brand-400/30 px-3 py-1.5 text-xs font-semibold text-brand-300 hover:bg-brand-500/25">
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
                  <div className="h-2 rounded-full bg-navy-950 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${summary.resume_status.completeness_score}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {summary.resume_status.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-navy-900 border border-slate-800 px-2 py-0.5 text-[11px] text-slate-300"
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
                <h2 className="text-base font-semibold text-white">Job Matching Overview</h2>
                <button
                  onClick={() => setShowJdModal(true)}
                  className="text-xs text-brand-400 hover:underline flex items-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add JD
                </button>
              </div>
              {summary?.job_match_overview ? (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-white">
                      {summary.job_match_overview.title}
                    </span>
                    <span className="font-mono font-bold text-brand-400">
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
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-400" />
                  Recommended Preparation
                </h2>
                <ul className="mt-3 space-y-2 text-xs text-slate-300">
                  {summary?.recommended_preparation.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {summary?.weak_skill_areas && summary.weak_skill_areas.length > 0 && (
                <div className="pt-3 border-t border-slate-800">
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
              <h2 className="text-base font-semibold text-white flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-brand-400" />
                Active &amp; Upcoming Sessions
              </h2>
              {summary?.upcoming_sessions && summary.upcoming_sessions.length > 0 ? (
                <div className="space-y-2">
                  {summary.upcoming_sessions.map((u) => (
                    <Link
                      key={u.id}
                      to={`/interview/${u.id}`}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-navy-900 px-3 py-2 text-xs hover:border-brand-500/40"
                    >
                      <span className="font-medium text-white truncate">{u.title}</span>
                      <span className="text-brand-400 font-semibold">Enter Room →</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl glass-card p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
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
                  className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Interview Mode
                </label>
                <select
                  value={interviewMode}
                  onChange={(e) => setInterviewMode(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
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
                  className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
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
                  className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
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
                  className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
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
                  className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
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
                  className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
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
                  className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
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
                    className="rounded border-slate-700 bg-navy-900 text-brand-500"
                  />
                  Enable Multi-Agent Panel Tiles (HR Manager + Technical Lead + Hiring Manager)
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recordingConsent}
                    onChange={(e) => setRecordingConsent(e.target.checked)}
                    className="rounded border-slate-700 bg-navy-900 text-brand-500"
                  />
                  I explicitly consent to optional session recording for post-interview replay.
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-slate-800 pt-4">
              <button
                onClick={() => setShowNewModal(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-navy-900"
              >
                Cancel
              </button>
              <button
                onClick={() => createInterviewMutation.mutate()}
                disabled={createInterviewMutation.isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-400"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg glass-card p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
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
                className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
              />
              <input
                value={jdCompany}
                onChange={(e) => setJdCompany(e.target.value)}
                placeholder="Company Name (Optional)"
                className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
              />
              <textarea
                rows={6}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste job description responsibilities and required skills..."
                className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setShowJdModal(false)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={() => createJdMutation.mutate()}
                disabled={createJdMutation.isPending || jdText.length < 20 || !jdTitle}
                className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400 disabled:opacity-50"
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
