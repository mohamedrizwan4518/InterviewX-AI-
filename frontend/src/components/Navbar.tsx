import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Compass,
  Globe,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Settings,
} from "lucide-react";
import { TRANSLATIONS, type UiLanguage } from "../i18n/translations";
import { useAuthStore } from "../stores/authStore";
import { useUiStore } from "../stores/uiStore";

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { language, setLanguage } = useUiStore();
  const t = TRANSLATIONS[language];
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#060911]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#060911] font-display font-extrabold text-sm tracking-tighter transition-transform group-hover:scale-105">
            IX
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-[15px] font-bold tracking-tight text-white">
              InterviewX
            </span>
            <span className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Studio
            </span>
          </div>
        </Link>

        {!isAuthenticated && (
          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-slate-400">
            <a href="/#how-it-works" className="hover:text-white transition-colors whitespace-nowrap">
              {t.navHowItWorks}
            </a>
            <a href="/#features" className="hover:text-white transition-colors whitespace-nowrap">
              {t.navFeatures}
            </a>
            <a href="/#interviewers" className="hover:text-white transition-colors whitespace-nowrap">
              {t.navInterviewers}
            </a>
            <a href="/#pricing" className="hover:text-white transition-colors whitespace-nowrap">
              {t.navPricing}
            </a>
            <a href="/#faq" className="hover:text-white transition-colors whitespace-nowrap">
              {t.navFaq}
            </a>
          </nav>
        )}

        <div className="flex items-center gap-2 whitespace-nowrap">
          <div className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs text-slate-300">
            <Globe className="h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="UI Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as UiLanguage)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="English" className="bg-[#0B1120]">English</option>
              <option value="Tamil" className="bg-[#0B1120]">தமிழ்</option>
              <option value="Hindi" className="bg-[#0B1120]">हिन्दी</option>
            </select>
          </div>

          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-[13px] font-medium text-white hover:bg-white/[0.08] transition-colors"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-blue-400" />
                {t.dashboard}
              </Link>
              <Link
                to="/analytics"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                <BarChart3 className="h-3.5 w-3.5 text-slate-400" />
                {t.analytics}
              </Link>
              <Link
                to="/coach"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                <Compass className="h-3.5 w-3.5 text-slate-400" />
                {t.coach}
              </Link>
              <Link
                to="/billing"
                className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/15 transition-colors"
              >
                <IndianRupee className="h-3 w-3" />
                {t.freePlan}
              </Link>
              <Link
                to="/settings"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
                title="Profile & Settings"
              >
                <Settings className="h-3.5 w-3.5 text-slate-400" />
                <span className="max-w-[100px] truncate">{user?.full_name ?? "Account"}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-1.5 text-[13px] font-medium text-slate-300 hover:text-white transition-colors"
              >
                {t.signIn}
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-1.5 text-[13px] font-semibold text-[#060911] hover:bg-slate-200 transition-colors"
              >
                {t.ctaStart}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
