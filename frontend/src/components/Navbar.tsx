import { Link, useNavigate } from "react-router-dom";
import { BarChart3, Compass, Globe, IndianRupee, ShieldCheck, Video, LogOut, LayoutDashboard, Settings } from "lucide-react";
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
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-navy-950/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/15 border border-brand-400/30 text-brand-400">
            <Video className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-white">
              InterviewX <span className="text-brand-400">AI</span>
            </span>
            <span className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
              Corporate Simulation
            </span>
          </div>
        </Link>

        {!isAuthenticated && (
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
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

        <div className="flex items-center gap-2.5 whitespace-nowrap">
          <div className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-navy-900 px-2 py-1.5 text-xs text-slate-300">
            <Globe className="h-3.5 w-3.5 text-brand-400" />
            <select
              aria-label="UI Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as UiLanguage)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none"
            >
              <option value="English" className="bg-navy-900">English</option>
              <option value="Tamil" className="bg-navy-900">தமிழ்</option>
              <option value="Hindi" className="bg-navy-900">हिन्दी</option>
            </select>
          </div>
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-navy-900 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-navy-800 transition-colors"
              >
                <LayoutDashboard className="h-4 w-4 text-brand-400" />
                {t.dashboard}
              </Link>
              <Link
                to="/analytics"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-2 text-sm text-slate-300 hover:bg-navy-900 transition-colors"
              >
                <BarChart3 className="h-4 w-4 text-brand-400" />
                {t.analytics}
              </Link>
              <Link
                to="/coach"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-2 text-sm text-slate-300 hover:bg-navy-900 transition-colors"
              >
                <Compass className="h-4 w-4 text-brand-400" />
                {t.coach}
              </Link>
              <Link
                to="/billing"
                className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors"
              >
                <IndianRupee className="h-4 w-4" />
                {t.freePlan}
              </Link>
              <Link
                to="/settings"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-2 text-sm text-slate-300 hover:bg-navy-900 transition-colors"
                title="Profile & Settings"
              >
                <Settings className="h-4 w-4" />
                <span className="max-w-[110px] truncate">{user?.full_name ?? "Account"}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 hover:text-white hover:bg-navy-900 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
              >
                {t.signIn}
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-400 transition-colors shadow-lg shadow-brand-500/20"
              >
                <ShieldCheck className="h-4 w-4" />
                {t.ctaStart}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
