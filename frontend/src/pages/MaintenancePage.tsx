import { motion } from "framer-motion";
import { Lock, ShieldAlert, Wrench } from "lucide-react";

export function MaintenancePage() {
  return (
    <div
      className="min-h-screen w-full text-slate-100 flex flex-col justify-between p-4 sm:p-6 overflow-hidden relative"
      style={{
        backgroundColor: "#0B0D13",
        backgroundImage:
          "radial-gradient(ellipse 65% 45% at 20% 10%, rgba(34, 211, 238, 0.14), transparent 60%), radial-gradient(ellipse 60% 45% at 82% 85%, rgba(244, 63, 94, 0.14), transparent 60%), radial-gradient(rgba(148,163,184,0.12) 1px, transparent 1px)",
        backgroundSize: "100% 100%, 100% 100%, 24px 24px",
      }}
    >
      {/* Top Cyber Telemetry Header */}
      <header className="mx-auto w-full max-w-6xl flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/25 bg-[#101420]/90 px-4 py-3 text-xs font-mono backdrop-blur-md">
        <div className="flex items-center gap-3">
          <img
            src="/interviewx-icon.svg"
            alt="InterviewX AI"
            className="h-7 w-7 rounded-lg ring-1 ring-cyan-400/40"
          />
          <span className="font-bold text-white tracking-wide">&gt;_ INTERVIEWX_AI</span>
          <span className="rounded bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] text-slate-400">
            SYS.STATUS_v2.5
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
            MAINTENANCE MODE
          </span>
          <span className="hidden sm:inline text-[10px] text-slate-400">
            ACCESS: LOCKED // HTTP 503
          </span>
        </div>
      </header>

      {/* Center Playful Error Monitor + HUD Board */}
      <main className="mx-auto w-full max-w-3xl my-8 relative">
        <div className="relative rounded-2xl border border-cyan-400/30 bg-[#101420]/90 p-6 sm:p-10 text-center shadow-[0_24px_60px_-18px_rgba(34,211,238,0.22)] backdrop-blur-xl">
          {/* HUD Corner Brackets */}
          <span className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t-2 border-l-2 border-cyan-400" />
          <span className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t-2 border-r-2 border-rose-400" />
          <span className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-rose-400" />
          <span className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-cyan-400" />

          {/* Playful Smoking Error Monitor SVG */}
          <div className="mx-auto max-w-[260px] mb-5 select-none">
            <svg viewBox="0 0 280 200" className="w-full h-auto overflow-visible">
              {/* Animated Left & Right Steam Puffs */}
              <motion.g
                animate={{ y: [-2, -10, -2], opacity: [0.65, 1, 0.65] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              >
                <circle cx="34" cy="148" r="10" fill="#e2e8f0" opacity="0.85" />
                <circle cx="46" cy="140" r="13" fill="#f8fafc" opacity="0.9" />
                <circle cx="24" cy="156" r="6" fill="#cbd5e1" opacity="0.7" />
                <path d="M52 130 Q44 118 55 112" stroke="#38bdf8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </motion.g>

              <motion.g
                animate={{ y: [-3, -12, -3], opacity: [0.65, 1, 0.65] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
              >
                <circle cx="246" cy="72" r="11" fill="#e2e8f0" opacity="0.85" />
                <circle cx="234" cy="82" r="14" fill="#f8fafc" opacity="0.9" />
                <circle cx="258" cy="64" r="6" fill="#cbd5e1" opacity="0.7" />
                <path d="M222 88 Q216 74 228 70" stroke="#fbbf24" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </motion.g>

              {/* Tilted Monitor Stand & Frame */}
              <g transform="rotate(-3 140 105)">
                <rect x="116" y="150" width="48" height="22" rx="4" fill="#cbd5e1" />
                <rect x="92" y="168" width="96" height="9" rx="4.5" fill="#94a3b8" />
                <rect x="44" y="34" width="192" height="122" rx="14" fill="#e2e8f0" stroke="#38bdf8" strokeOpacity="0.4" strokeWidth="2" />
                <rect x="54" y="44" width="172" height="96" rx="8" fill="#0f172a" />

                {/* Red X X Eyes */}
                <path d="M88 72 L108 92 M108 72 L88 92" stroke="#f43f5e" strokeWidth="8" strokeLinecap="round" />
                <path d="M172 72 L192 92 M192 72 L172 92" stroke="#f43f5e" strokeWidth="8" strokeLinecap="round" />

                {/* Sad Frown Mouth */}
                <path d="M116 122 Q140 98 164 122" stroke="#f43f5e" strokeWidth="8" fill="none" strokeLinecap="round" />
              </g>
            </svg>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/35 bg-rose-500/15 px-3.5 py-1 font-mono text-[11px] font-bold text-rose-300 mb-3">
            <ShieldAlert className="h-3.5 w-3.5" />
            SORRY! ERROR — TECHNICAL DIFFICULTIES
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
            Our Servers Needed a Quick Coffee Break
          </h1>
          <p className="mt-2.5 text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
            <strong>InterviewX AI</strong> is temporarily paused for technical maintenance and system
            upgrades. Nobody can log in, start sessions, or run assessments until we reopen.
          </p>

          {/* 3-Module Cyber Telemetry Status Strip */}
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left font-mono text-[11px]">
            <div className="rounded-xl border border-cyan-400/25 bg-[#0B0D13] p-3">
              <span className="inline-flex items-center gap-1.5 text-cyan-300 font-semibold">
                <Wrench className="h-3.5 w-3.5" />
                CORE API GATEWAY
              </span>
              <p className="mt-1 text-slate-400">Paused · Inspecting Circuits</p>
            </div>
            <div className="rounded-xl border border-amber-400/25 bg-[#0B0D13] p-3">
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                <ShieldAlert className="h-3.5 w-3.5" />
                AI INTERVIEW ROOMS
              </span>
              <p className="mt-1 text-slate-400">Offline · Tuning Avatars</p>
            </div>
            <div className="rounded-xl border border-rose-400/25 bg-[#0B0D13] p-3">
              <span className="inline-flex items-center gap-1.5 text-rose-300 font-semibold">
                <Lock className="h-3.5 w-3.5" />
                ASSESSMENT ACCESS
              </span>
              <p className="mt-1 text-slate-400">Locked Until Reopened</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 font-mono text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-semibold">
              <Lock className="h-3.5 w-3.5" />
              Public Access Disabled During Maintenance
            </span>
            <span className="text-[11px] text-amber-300/80">
              DIAGNOSTIC ID: IX-503-PAUSE
            </span>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-6xl text-center font-mono text-[11px] text-slate-500 pb-2">
        InterviewX AI · Temporarily Closed for Technical Maintenance · Please Check Back Soon
      </footer>
    </div>
  );
}
