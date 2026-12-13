import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Compass,
  Globe,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Settings,
  Video,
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
    <header className="sticky top-0 z-50 border-b border-blue-400/15 bg-[#070B1A]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-cyan-400 text-white shadow-md shadow-blue-500/30 transition-transform group-hover:scale-105">
            <Video className="h-4.5 w-4.5" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-base font-extrabold tracking-tight text-white">
              InterviewX{" "}
              <span className="bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">
                AI
              </span>
            </span>
          </div>
        </Link>

        {!isAuthenticated && (
          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-slate-300">
            <a href="/#how-it-works" className="hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t.navHowItWorks}
            </a>
            <a href="/#features" className="hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t.navFeatures}
            </a>
            <a href="/#interviewers" className="hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t.navInterviewers}
            </a>
            <a href="/#pricing" className="hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t.navPricing}
            </a>
            <a href="/#faq" className="hover:text-cyan-300 transition-colors whitespace-nowrap">
              {t.navFaq}
            </a>
          </nav>
        )}

        <div className="flex items-center gap-2.5 whitespace-nowrap">
          <div className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-blue-400/20 bg-blue-500/10 px-2.5 py-1.5 text-xs text-cyan-200">
            <Globe className="h-3.5 w-3.5 text-cyan-400" />
            <select
              aria-label="UI Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as UiLanguage)}
              className="bg-transparent text-xs text-slate-100 focus:outline-none cursor-pointer"
            >
              <option value="English" className="bg-[#0B1228]">English</option>
              <option value="Tamil" className="bg-[#0B1228]">தமிழ்</option>
              <option value="Hindi" className="bg-[#0B1228]">हिन्दी</option>
            </select>
          </div>

          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400/30 bg-blue-500/15 px-3 py-1.5 text-[13px] font-medium text-blue-200 hover:bg-blue-500/25 transition-colors"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-cyan-300" />
                {t.dashboard}
              </Link>
              <Link
                to="/analytics"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-300 hover:text-cyan-300 hover:bg-white/[0.05] transition-colors"
              >
                <BarChart3 className="h-3.5 w-3.5 text-indigo-400" />
                {t.analytics}
              </Link>
              <Link
                to="/coach"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-300 hover:text-cyan-300 hover:bg-white/[0.05] transition-colors"
              >
                <Compass className="h-3.5 w-3.5 text-violet-400" />
                {t.coach}
              </Link>
              <Link
                to="/billing"
                className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 transition-colors"
              >
                <IndianRupee className="h-3 w-3" />
                {t.freePlan}
              </Link>
              <Link
                to="/settings"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-200 hover:border-blue-400/40 transition-colors"
                title="Profile & Settings"
              >
                <Settings className="h-3.5 w-3.5 text-cyan-400" />
                <span className="max-w-[100px] truncate">{user?.full_name ?? "Account"}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/10 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-1.5 text-[13px] font-medium text-slate-200 hover:text-cyan-300 transition-colors"
              >
                {t.signIn}
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-lg btn-vibrant px-4 py-2 text-[13px]"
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
