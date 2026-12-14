export interface ReadinessCardParams {
  candidateName: string;
  sessionTitle: string;
  mode: string;
  overallScore: number;
  technicalScore: number;
  communicationScore: number;
  relevanceScore: number;
  problemSolvingScore: number;
  projectScore: number;
}

export function downloadReadinessCardPng(params: ReadinessCardParams): void {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Deep Midnight Indigo Background + Aurora Prism Glows
  const bg = ctx.createLinearGradient(0, 0, 1200, 630);
  bg.addColorStop(0, "#070b1e");
  bg.addColorStop(0.55, "#0f1735");
  bg.addColorStop(1, "#171133");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 630);

  const glow1 = ctx.createRadialGradient(180, 90, 20, 180, 90, 420);
  glow1.addColorStop(0, "rgba(56, 189, 248, 0.25)");
  glow1.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, 1200, 630);

  const glow2 = ctx.createRadialGradient(1040, 520, 20, 1040, 520, 460);
  glow2.addColorStop(0, "rgba(168, 85, 247, 0.28)");
  glow2.addColorStop(1, "rgba(168, 85, 247, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 1200, 630);

  // Card Frame
  ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 36, 1128, 558, 28);
  ctx.stroke();

  // Brand Header
  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 20px monospace";
  ctx.fillText("AURELIA PREP · VERIFIED SIMULATION SCORECARD", 76, 98);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText(params.candidateName || "Candidate", 76, 162);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "24px sans-serif";
  ctx.fillText(`${params.sessionTitle}  •  ${params.mode.toUpperCase()}`, 76, 204);

  // Overall Score Pill
  const scoreGrad = ctx.createLinearGradient(880, 82, 1120, 220);
  scoreGrad.addColorStop(0, "#38bdf8");
  scoreGrad.addColorStop(0.55, "#a855f7");
  scoreGrad.addColorStop(1, "#fbbf24");
  ctx.fillStyle = "rgba(15, 23, 53, 0.9)";
  ctx.beginPath();
  ctx.roundRect(875, 76, 248, 150, 22);
  ctx.fill();
  ctx.strokeStyle = scoreGrad;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 16px monospace";
  ctx.fillText("OVERALL READINESS", 912, 118);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 64px monospace";
  ctx.fillText(`${params.overallScore}`, 920, 192);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "24px monospace";
  ctx.fillText("/100", 1015, 192);

  // Category Bars
  const cats: Array<[string, number, string]> = [
    ["Technical Knowledge", params.technicalScore, "#38bdf8"],
    ["Communication Clarity", params.communicationScore, "#a855f7"],
    ["Problem Solving", params.problemSolvingScore, "#10b981"],
    ["Project Understanding", params.projectScore, "#fbbf24"],
    ["Answer Relevance", params.relevanceScore, "#fb7185"],
  ];

  cats.forEach(([label, score, color], idx) => {
    const y = 278 + idx * 54;
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(label, 76, y);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 20px monospace";
    ctx.fillText(`${score}/100`, 420, y);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.roundRect(530, y - 18, 590, 20, 10);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(530, y - 18, Math.max(24, (590 * score) / 100), 20, 10);
    ctx.fill();
  });

  // Footer
  ctx.fillStyle = "#64748b";
  ctx.font = "16px monospace";
  ctx.fillText(
    "aurelia-prep.vercel.app  •  Face the Interview. Master the Experience. Get Hired.",
    76,
    562
  );

  const link = document.createElement("a");
  link.download = `aurelia-prep-readiness-${params.overallScore}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
