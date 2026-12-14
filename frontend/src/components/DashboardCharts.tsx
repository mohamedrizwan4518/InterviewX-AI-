import { motion } from "framer-motion";

export type DashboardVariant = "hologram" | "emerald" | "cyber";

export function ReadinessRing({
  score,
  label = "Readiness",
  variant = "hologram",
}: {
  score: number;
  label?: string;
  variant?: DashboardVariant;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (clamped / 100) * circ;

  const stops =
    variant === "emerald"
      ? ["#fbbf24", "#10b981"]
      : variant === "cyber"
      ? ["#22d3ee", "#f43f5e", "#a3e635"]
      : ["#38bdf8", "#818cf8", "#fbbf24"];

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="144" height="144" viewBox="0 0 144 144" className="-rotate-90">
        <defs>
          <linearGradient id={`ring-grad-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stops[0]} />
            <stop offset="55%" stopColor={stops[1]} />
            <stop offset="100%" stopColor={stops[2] ?? stops[1]} />
          </linearGradient>
          <filter id="ring-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="11"
        />
        <motion.circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke={`url(#ring-grad-${variant})`}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          filter="url(#ring-glow)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-3xl font-extrabold text-white tracking-tight">
          {clamped}%
        </span>
        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
          {label}
        </span>
      </div>
    </div>
  );
}

export function HexSkillRadar({
  axes,
  variant = "hologram",
}: {
  axes: Array<{ label: string; value: number }>;
  variant?: DashboardVariant;
}) {
  const cx = 135;
  const cy = 115;
  const maxR = 76;
  const count = Math.max(axes.length, 3);

  const pointAt = (idx: number, pct: number) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    const r = (Math.max(10, Math.min(100, pct)) / 100) * maxR;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
  };

  const polyPoints = axes.map((a, idx) => pointAt(idx, a.value).join(",")).join(" ");

  const strokeColor =
    variant === "emerald" ? "#34d399" : variant === "cyber" ? "#22d3ee" : "#38bdf8";
  const fillEnd =
    variant === "emerald"
      ? "rgba(251,191,36,0.22)"
      : variant === "cyber"
      ? "rgba(244,63,94,0.26)"
      : "rgba(168,85,247,0.26)";

  return (
    <svg viewBox="0 0 270 232" className="w-full max-w-[270px] mx-auto overflow-visible">
      <defs>
        <linearGradient id={`radar-fill-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
          <stop offset="100%" stopColor={fillEnd} />
        </linearGradient>
      </defs>

      {[25, 50, 75, 100].map((lvl) => (
        <polygon
          key={lvl}
          points={axes.map((_, idx) => pointAt(idx, lvl).join(",")).join(" ")}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="1"
        />
      ))}

      {axes.map((a, idx) => {
        const [x, y] = pointAt(idx, 100);
        const [lx, ly] = pointAt(idx, 124);
        return (
          <g key={a.label}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            <text
              x={lx}
              y={ly + 3}
              textAnchor="middle"
              fill="#cbd5e1"
              fontSize="9.5"
              fontFamily="monospace"
            >
              {a.label}
            </text>
          </g>
        );
      })}

      <motion.polygon
        points={polyPoints}
        fill={`url(#radar-fill-${variant})`}
        stroke={strokeColor}
        strokeWidth="2.2"
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55 }}
      />

      {axes.map((a, idx) => {
        const [px, py] = pointAt(idx, a.value);
        return (
          <circle
            key={`${a.label}-dot`}
            cx={px}
            cy={py}
            r="3.5"
            fill={variant === "cyber" ? "#f43f5e" : "#fbbf24"}
            stroke="#060914"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}

export function WaveProgressChart({
  series,
  variant = "hologram",
}: {
  series: Array<{ label: string; overall: number; technical: number }>;
  variant?: DashboardVariant;
}) {
  const data =
    series.length >= 2
      ? series
      : [
          { label: "Start", overall: Math.max(series[0]?.overall ?? 64, 48), technical: Math.max(series[0]?.technical ?? 60, 44) },
          { label: "Current", overall: series[0]?.overall ?? 76, technical: series[0]?.technical ?? 78 },
        ];

  const w = 480;
  const h = 156;
  const padX = 24;
  const padY = 18;
  const usableW = w - padX * 2;
  const usableH = h - padY * 2;

  const toCoords = (vals: number[]) =>
    vals.map((v, i) => ({
      x: padX + (i * usableW) / Math.max(vals.length - 1, 1),
      y: padY + usableH - (Math.max(0, Math.min(100, v)) / 100) * usableH,
      v,
    }));

  const buildSmoothPath = (pts: Array<{ x: number; y: number }>) => {
    if (!pts.length) return "";
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const mx = (p0.x + p1.x) / 2;
      d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const overallPts = toCoords(data.map((d) => d.overall));
  const techPts = toCoords(data.map((d) => d.technical));
  const overallLine = buildSmoothPath(overallPts);
  const techLine = buildSmoothPath(techPts);
  const areaLine = `${overallLine} L ${overallPts[overallPts.length - 1].x} ${h - padY} L ${overallPts[0].x} ${h - padY} Z`;

  const c1 = variant === "emerald" ? "#fbbf24" : variant === "cyber" ? "#22d3ee" : "#38bdf8";
  const c2 = variant === "emerald" ? "#34d399" : variant === "cyber" ? "#a3e635" : "#a855f7";

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${w} ${h + 22}`} className="w-full overflow-visible">
        <defs>
          <linearGradient id={`wave-area-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c1} stopOpacity="0.32" />
            <stop offset="100%" stopColor={c1} stopOpacity="0" />
          </linearGradient>
        </defs>

        {[25, 50, 75, 100].map((g) => {
          const gy = padY + usableH - (g / 100) * usableH;
          return (
            <line
              key={g}
              x1={padX}
              y1={gy}
              x2={w - padX}
              y2={gy}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 3"
            />
          );
        })}

        <path d={areaLine} fill={`url(#wave-area-${variant})`} />
        <motion.path
          d={techLine}
          fill="none"
          stroke={c2}
          strokeWidth="2.4"
          strokeLinecap="round"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7 }}
        />
        <motion.path
          d={overallLine}
          fill="none"
          stroke={c1}
          strokeWidth="2.8"
          strokeLinecap="round"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        />

        {overallPts.map((pt, i) => (
          <g key={`${data[i].label}-${i}`}>
            <circle cx={pt.x} cy={pt.y} r="4" fill={c1} stroke="#070b1a" strokeWidth="1.8" />
            <circle cx={techPts[i].x} cy={techPts[i].y} r="3.2" fill={c2} stroke="#070b1a" strokeWidth="1.5" />
            <text
              x={pt.x}
              y={h + 10}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="10"
              fontFamily="monospace"
            >
              {data[i].label}
            </text>
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c1 }} />
            Overall Readiness
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c2 }} />
            Technical Depth
          </span>
        </div>
        {series.length < 2 && (
          <span className="text-[10px] text-slate-400">Preview baseline — updates live per session</span>
        )}
      </div>
    </div>
  );
}
