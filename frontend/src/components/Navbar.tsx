import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Compass,
  Globe,
  IndianRupee,
  Layers,
  LayoutDashboard,
  LogOut,
  Settings,
  Zap,
} from "lucide-react";
import { TRANSLATIONS, type UiLanguage } from "../i18n/translations";
import { resolveMediaUrl } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import { type StudioTheme, useUiStore } from "../stores/uiStore";

const THEME_OPTIONS: Array<{ id: StudioTheme; label: string; swatch: string }> = [
  { id: "aurora-prism", label: "Aurora Prism (Cyan · Violet · Gold)", swatch: "linear-gradient(135deg, #38BDF8, #A855F7, #FBBF24)" },
  { id: "navy-gold", label: "Royal Navy & Gold", swatch: "linear-gradient(135deg, #FBBF24, #38BDF8)" },
  { id: "emerald-cyan", label: "Emerald & Cyan Studio", swatch: "linear-gradient(135deg, #10B981, #06B6D4)" },
  { id: "sunset-violet", label: "Coral Sunset & Violet", swatch: "linear-gradient(135deg, #FB7185, #C084FC, #F59E0B)" },
];

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const { language, theme, setLanguage, setTheme } = useUiStore();
  const t = TRANSLATIONS[language];
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-xl"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg-canvas) 88%, transparent)",
        borderColor: "var(--border-muted)",
      }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 group">
          <img
            src="/interviewx-icon.svg"
            alt="InterviewX AI"
            className="h-10 w-10 rounded-xl object-cover ring-1 ring-sky-400/40 shadow-[0_0_18px_rgba(56,189,248,0.35)] transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display text-base font-extrabold tracking-tight text-white">
              InterviewX <span className="hero-gradient-text">AI</span>
            </span>
            <span className="text-[10px] font-medium tracking-wider text-slate-400 uppercase mt-0.5">
              AI Interview Studio
            </span>
          </div>
        </Link>

        {!isAuthenticated && (
          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-slate-300">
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
          {/* Interactive Theme Switcher (Themes 4, 6, 10) */}
          <div
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5"
            style={{
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border-muted)",
            }}
            title="Switch Executive Theme"
          >
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-label={opt.label}
                title={opt.label}
                onClick={() => setTheme(opt.id)}
                className={`h-4 w-4 rounded-full transition-transform ${
                  theme === opt.id ? "scale-110 ring-2 ring-white/80" : "opacity-60 hover:opacity-100"
                }`}
                style={{ background: opt.swatch }}
              />
            ))}
          </div>

          <div
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
            style={{
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border-muted)",
            }}
          >
            <Globe className="h-3.5 w-3.5 accent-text" />
            <select
              aria-label="UI Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as UiLanguage)}
              className="bg-transparent text-xs text-slate-100 focus:outline-none cursor-pointer"
            >
              <option value="English" className="bg-[#121214]">English</option>
              <option value="Tamil" className="bg-[#121214]">தமிழ்</option>
              <option value="Hindi" className="bg-[#121214]">हिन्दी</option>
            </select>
          </div>

          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg accent-pill px-3 py-1.5 text-[13px] font-semibold hover:brightness-110 transition-all"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {t.dashboard}
              </Link>
              <Link
                to="/analytics"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                <BarChart3 className="h-3.5 w-3.5 accent-text" />
                {t.analytics}
              </Link>
              <Link
                to="/arena"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                <Zap className="h-3.5 w-3.5 accent-text" />
                {t.arena}
              </Link>
              <Link
                to="/architecture"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                <Layers className="h-3.5 w-3.5 text-sky-400" />
                Design Lab
              </Link>
              <Link
                to="/coach"
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.05] transition-colors"
              >
                <Compass className="h-3.5 w-3.5 accent-text" />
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
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-200 hover:border-white/25 transition-colors"
                title="Profile & Settings"
              >
                {resolveMediaUrl(user?.profile?.photo_url) ? (
                  <img
                    src={resolveMediaUrl(user?.profile?.photo_url) ?? ""}
                    alt={user?.full_name ?? "Candidate"}
                    className="h-5 w-5 rounded-full object-cover border border-amber-400/50"
                  />
                ) : (
                  <Settings className="h-3.5 w-3.5 accent-text" />
                )}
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
                className="rounded-lg px-3.5 py-1.5 text-[13px] font-medium text-slate-200 hover:text-white transition-colors"
              >
                {t.signIn}
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-lg btn-executive px-4 py-2 text-[13px]"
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
