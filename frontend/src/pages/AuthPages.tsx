import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Check, CheckCircle2, Lock, Mail, User } from "lucide-react";
import { api } from "../services/api";
import { useAuthStore } from "../stores/authStore";

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Studio Overview */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-white/[0.07] bg-[#080C16] bg-grid-subtle p-10">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#060911] font-display font-extrabold text-sm">
            IX
          </div>
          <span className="font-display text-base font-bold text-white">InterviewX Studio</span>
        </Link>

        <div className="space-y-6">
          <p className="font-mono text-xs uppercase tracking-widest text-blue-400">
            Corporate Assessment Environment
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
      <div className="lg:col-span-7 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md space-y-6">
          <Link to="/" className="flex lg:hidden items-center gap-2.5 mb-6">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#060911] font-display font-extrabold text-sm">
              IX
            </div>
            <span className="font-display text-base font-bold text-white">InterviewX Studio</span>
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
          className="w-full rounded-lg bg-white py-2.5 text-sm font-semibold text-[#060911] hover:bg-slate-200 disabled:opacity-60 transition-colors"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p className="text-xs text-slate-400">
        New to InterviewX Studio?{" "}
        <Link to="/register" className="font-semibold text-white hover:underline">
          Create Candidate Account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { setTokens, fetchMe } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", {
        full_name: fullName,
        email,
        password,
        target_role: targetRole || undefined,
      });
      setTokens(data.access_token, data.refresh_token);
      if (data.verification_token_preview) {
        await api.post("/auth/verify-email", { token: data.verification_token_preview });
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

  return (
    <AuthShell
      title="Create Candidate Account"
      subtitle="Free open launch access — start your photorealistic interview in seconds."
    >
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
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
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B1120] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@example.com"
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B1120] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Target Role (Optional)
          </label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g., Senior Python AI Engineer"
            className="w-full rounded-lg border border-white/[0.1] bg-[#0B1120] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
          />
        </div>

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
              className="w-full rounded-lg border border-white/[0.1] bg-[#0B1120] pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-white py-2.5 text-sm font-semibold text-[#060911] hover:bg-slate-200 disabled:opacity-60 transition-colors"
        >
          {loading ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <p className="text-xs text-slate-400">
        Already registered?{" "}
        <Link to="/login" className="font-semibold text-white hover:underline">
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
            className="w-full rounded-lg border border-white/[0.1] bg-[#0B1120] px-4 py-2.5 text-sm text-white"
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-white py-2.5 text-sm font-semibold text-[#060911] hover:bg-slate-200"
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
            className="w-full rounded-lg border border-white/[0.1] bg-[#0B1120] px-4 py-2.5 text-sm text-white"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (8+ chars)"
            className="w-full rounded-lg border border-white/[0.1] bg-[#0B1120] px-4 py-2.5 text-sm text-white"
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-white py-2.5 text-sm font-semibold text-[#060911] hover:bg-slate-200"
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
            className="block w-full rounded-lg bg-white py-2.5 text-center text-sm font-semibold text-[#060911]"
          >
            Return to Sign In
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
