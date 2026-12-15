import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import {
  CareerAndSkillsSection,
  EMPTY_PROFILE_DRAFT,
  ExperienceProjectsSection,
  MediaUploadCard,
  type ProfileDraft,
  toDossierPayload,
} from "../components/CandidateProfileEditor";
import { api } from "../services/api";
import { useAuthStore } from "../stores/authStore";

function AuthShell({
  title,
  subtitle,
  wide = false,
  children,
}: {
  title: string;
  subtitle: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas text-slate-100 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Studio Overview */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-white/[0.08] bg-inset p-10">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/interviewx-icon.svg"
            alt="InterviewX AI"
            className="h-10 w-10 rounded-xl object-cover ring-1 ring-sky-400/40 shadow-[0_0_18px_rgba(56,189,248,0.35)]"
          />
          <span className="font-display text-base font-extrabold text-white">
            InterviewX <span className="hero-gradient-text">AI</span>
          </span>
        </Link>

        <div className="space-y-6">
          <p className="font-mono text-xs uppercase tracking-widest accent-text">
            Executive Interview Workspace
          </p>
          <h2 className="font-display text-3xl font-bold text-white leading-tight">
            Face the Interview. Master the Experience. Get Hired.
          </h2>
          <ul className="space-y-3 text-sm text-slate-300">
            {[
              "Photorealistic WebRTC AI-generated interviewers",
              "Real-time PDF/DOCX resume cross-questioning",
              "Isolated Monaco coding sandbox (Python, JS, Java, C++, SQL)",
              "Transparent 5-category rubric & PDF reports",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="font-mono text-[11px] text-slate-500">
          AI-Generated Interviewers Disclosed • Consent-First Privacy
        </p>
      </div>

      {/* Right Form */}
      <div className="lg:col-span-7 flex items-center justify-center px-6 py-10">
        <div className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} space-y-6`}>
          <Link to="/" className="flex lg:hidden items-center gap-2.5 mb-6">
            <img
              src="/interviewx-icon.svg"
              alt="InterviewX AI"
              className="h-9 w-9 rounded-xl object-cover ring-1 ring-sky-400/40 shadow-[0_0_16px_rgba(56,189,248,0.3)]"
            />
            <span className="font-display text-base font-extrabold text-white">
              InterviewX <span className="hero-gradient-text">AI</span>
            </span>
          </Link>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">{title}</h1>
            <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { setTokens, fetchMe } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      setTokens(data.access_token, data.refresh_token);
      await fetchMe();
      navigate("/dashboard");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Unable to sign in. Please check your credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in to Studio"
      subtitle="Access your interview workspace, resumes, and performance reports."
    >
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B1120] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-slate-300">Password</label>
            <Link to="/forgot-password" className="text-xs text-blue-400 hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B1120] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl btn-vibrant py-2.5 text-sm disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p className="text-xs text-slate-400">
        New to InterviewX AI?{" "}
        <Link to="/register" className="font-semibold text-white hover:underline">
          Create Candidate Account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeStatusText, setResumeStatusText] = useState<string>("");
  const [draft, setDraft] = useState<ProfileDraft>(EMPTY_PROFILE_DRAFT);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { setTokens, fetchMe } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    };
  }, [photoPreviewUrl]);

  const handlePhotoSelect = (file: File) => {
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const handleResumeSelect = async (file: File) => {
    setResumeFile(file);
    setResumeStatusText("Extracting skills, education & projects...");
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await api.post("/auth/preview-resume", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const parsed = data.parsed_data || {};
      if (!fullName && parsed.candidate_name) {
        setFullName(String(parsed.candidate_name));
      }
      setDraft((prev) => ({
        ...prev,
        skills: Array.from(new Set([...(prev.skills || []), ...(parsed.skills || [])])),
        education:
          parsed.education?.length > 0 && !prev.education[0]?.institution
            ? parsed.education.slice(0, 3).map((line: string) => ({
                degree: line.slice(0, 100),
                institution: "",
                field_of_study: "",
                year: "",
                grade: "",
              }))
            : prev.education,
        experience:
          parsed.experience?.length > 0 && !prev.experience[0]?.role
            ? parsed.experience.slice(0, 3).map((line: string) => ({
                role: line.slice(0, 100),
                company: "",
                kind: line.toLowerCase().includes("intern") ? "Internship" : "Full-Time",
                duration: "",
                highlights: line,
              }))
            : prev.experience,
        projects:
          parsed.projects?.length > 0 && !prev.projects[0]?.name
            ? parsed.projects.slice(0, 3).map((line: string) => ({
                name: line.slice(0, 100),
                tech_stack: "",
                description: line,
                link: "",
              }))
            : prev.projects,
        certifications:
          parsed.certifications?.length > 0 && !prev.certifications[0]?.name
            ? parsed.certifications.slice(0, 3).map((line: string) => ({
                name: line.slice(0, 120),
                issuer: "",
                year: "",
                credential_id: "",
              }))
            : prev.certifications,
        achievements: parsed.achievements?.length ? parsed.achievements.slice(0, 5) : prev.achievements,
      }));
      setResumeStatusText(`Parsed (${data.completeness_score ?? 0}% complete) — details auto-filled`);
    } catch {
      setResumeStatusText("Attached — will upload & index on account creation");
    }
  };

  const completeRegistration = async () => {
    setError("");
    if (!fullName.trim() || !email.trim()) {
      setError("Full name and email address are required.");
      setStep(1);
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      setStep(1);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", {
        full_name: fullName,
        email,
        password,
        target_role: draft.targetRole || undefined,
        target_company: draft.targetCompany || undefined,
        headline: draft.headline || undefined,
        experience_years: Number(draft.experienceYears || 0),
        preferred_language: draft.preferredLanguage || "English",
        bio: draft.bio || undefined,
        dossier: toDossierPayload(draft),
      });
      setTokens(data.access_token, data.refresh_token);
      if (data.verification_token_preview) {
        await api.post("/auth/verify-email", { token: data.verification_token_preview });
      }
      if (photoFile) {
        const photoForm = new FormData();
        photoForm.append("file", photoFile);
        await api.post("/auth/me/photo", photoForm, {
          headers: { "Content-Type": "multipart/form-data" },
        }).catch(() => {});
      }
      if (resumeFile) {
        const resForm = new FormData();
        resForm.append("file", resumeFile);
        await api.post("/resumes/upload", resForm, {
          headers: { "Content-Type": "multipart/form-data" },
        }).catch(() => {});
      }
      await fetchMe();
      navigate("/dashboard");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Registration failed.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleStepNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (step === 1) {
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
      return;
    }
    completeRegistration();
  };

  return (
    <AuthShell
      wide
      title="Create Complete Candidate Profile"
      subtitle="Upload your photo, resume, education, projects, internships, and certifications—our AI uses every detail for realistic cross-questioning."
    >
      {/* 3-Step Wizard Progress Bar */}
      <div className="grid grid-cols-3 gap-2 text-[11px]">
        {[
          { num: 1, label: "Account, Photo & Resume" },
          { num: 2, label: "Targets, Skills & Education" },
          { num: 3, label: "Experience, Projects & Certs" },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => {
              if (item.num === 1 || (fullName && email && password.length >= 8)) {
                setStep(item.num as 1 | 2 | 3);
              }
            }}
            className={`rounded-xl border px-3 py-2 text-left transition-all ${
              step === item.num
                ? "accent-pill font-semibold"
                : step > item.num
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                : "border-white/[0.08] bg-inset text-slate-400"
            }`}
          >
            <span className="font-mono text-[10px] block">STEP {item.num}</span>
            <span className="truncate block">{item.label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleStepNext} className="space-y-4">
        {step === 1 && (
          <div className="space-y-4">
            <MediaUploadCard
              photoPreviewUrl={photoPreviewUrl}
              onPhotoSelect={handlePhotoSelect}
              resumeFileName={resumeFile?.name ?? null}
              onResumeSelect={handleResumeSelect}
              resumeStatusText={resumeStatusText}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-lg border border-white/[0.1] bg-inset pl-10 pr-4 py-2.5 text-sm text-[#FAF8F5] placeholder-slate-500 focus:border-amber-400/50 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aarav@example.com"
                    className="w-full rounded-lg border border-white/[0.1] bg-inset pl-10 pr-4 py-2.5 text-sm text-[#FAF8F5] placeholder-slate-500 focus:border-amber-400/50 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-white/[0.1] bg-inset pl-10 pr-4 py-2.5 text-sm text-[#FAF8F5] placeholder-slate-500 focus:border-amber-400/50 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Target Role (Quick Start)
                </label>
                <input
                  type="text"
                  value={draft.targetRole}
                  onChange={(e) => setDraft((d) => ({ ...d, targetRole: e.target.value }))}
                  placeholder="e.g., Senior Python AI Engineer"
                  className="w-full rounded-lg border border-white/[0.1] bg-inset px-4 py-2.5 text-sm text-[#FAF8F5] placeholder-slate-500 focus:border-amber-400/50 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && <CareerAndSkillsSection draft={draft} setDraft={setDraft} />}

        {step === 3 && <ExperienceProjectsSection draft={draft} setDraft={setDraft} />}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-amber-400/40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">
              All fields can also be updated later in Profile Settings.
            </span>
          )}

          <div className="flex items-center gap-2.5 ml-auto">
            {step < 3 && (
              <button
                type="button"
                disabled={loading}
                onClick={completeRegistration}
                className="rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-amber-400/40 disabled:opacity-50"
              >
                {loading ? "Creating..." : "Finish & Launch Now"}
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="btn-executive inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm disabled:opacity-60"
            >
              {step < 3 ? (
                <>
                  Next: {step === 1 ? "Education & Skills" : "Projects & Certs"}
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : loading ? (
                "Saving Profile & Creating Account..."
              ) : (
                "Create Complete Profile"
              )}
            </button>
          </div>
        </div>
      </form>

      <p className="text-xs text-slate-400">
        Already registered?{" "}
        <Link to="/login" className="font-semibold text-[#FAF8F5] hover:underline">
          Sign In
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [stage, setStage] = useState<"request" | "reset" | "done">("request");
  const [message, setMessage] = useState("");

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await api.post("/auth/forgot-password", { email });
    setMessage(data.message);
    if (data.reset_token_preview) {
      setToken(data.reset_token_preview);
    }
    setStage("reset");
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/auth/reset-password", { token, new_password: newPassword });
    setStage("done");
  };

  return (
    <AuthShell title="Reset Password" subtitle="Recover access to your candidate profile.">
      {stage === "request" && (
        <form onSubmit={handleRequest} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Registered email address"
            className="w-full rounded-lg border border-white/[0.1] bg-inset px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
          />
          <button
            type="submit"
            className="btn-executive w-full rounded-lg py-2.5 text-sm font-semibold"
          >
            Request Reset Token
          </button>
        </form>
      )}

      {stage === "reset" && (
        <form onSubmit={handleReset} className="space-y-4">
          <p className="text-xs text-slate-300">{message}</p>
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Reset token"
            className="w-full rounded-lg border border-white/[0.1] bg-inset px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (8+ chars)"
            className="w-full rounded-lg border border-white/[0.1] bg-inset px-4 py-2.5 text-sm text-white focus:border-amber-400/50 focus:outline-none"
          />
          <button
            type="submit"
            className="btn-executive w-full rounded-lg py-2.5 text-sm font-semibold"
          >
            Update Password
          </button>
        </form>
      )}

      {stage === "done" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 text-sm">
            <CheckCircle2 className="h-5 w-5" />
            <span>Password updated successfully.</span>
          </div>
          <Link
            to="/login"
            className="btn-executive block w-full rounded-lg py-2.5 text-center text-sm font-semibold"
          >
            Return to Sign In
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
