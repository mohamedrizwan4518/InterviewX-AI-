import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { BarChart3, Download, Layers, TrendingUp } from "lucide-react";
import { Navbar } from "../components/Navbar";
import { api } from "../services/api";

interface AnalyticsData {
  total_sessions: number;
  completed_sessions: number;
  completion_rate: number;
  timeline: Array<{
    session_id: string;
    title: string;
    date: string;
    mode: string;
    overall: number;
    technical: number;
    communication: number;
    problem_solving: number;
  }>;
  mode_breakdown: Array<{ mode: string; count: number }>;
  difficulty_breakdown: Array<{ difficulty: string; count: number }>;
  top_weak_topics: Array<{ topic: string; occurrences: number }>;
}

export function AnalyticsPage() {
  const { data, isLoading } = useQuery<AnalyticsData>({
    queryKey: ["analytics-overview"],
    queryFn: async () => (await api.get("/analytics/overview")).data,
  });

  const downloadPdf = async (sessionId: string) => {
    const resp = await api.get(`/analytics/sessions/${sessionId}/report.pdf`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(new Blob([resp.data], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `aurelia-prep-report-${sessionId.slice(0, 8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-canvas text-[#FAF8F5]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="studio-surface-accent rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest accent-text">
              Performance Intelligence
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#FAF8F5]">
              Analytics &amp; PDF Reports
            </h1>
          </div>
          <div className="flex items-center gap-6 text-sm">
            <div>
              <span className="text-xs text-slate-400 block">Total Sessions</span>
              <span className="font-mono text-lg font-bold text-[#FAF8F5]">
                {isLoading ? "—" : data?.total_sessions ?? 0}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Completion Rate</span>
              <span className="font-mono text-lg font-bold text-emerald-400">
                {isLoading ? "—" : `${data?.completion_rate ?? 0}%`}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 glass-card p-6">
            <h2 className="text-base font-semibold text-[#FAF8F5] flex items-center gap-2 mb-4">
              <TrendingUp className="h-4 w-4 accent-text" />
              Completed Interviews &amp; Downloadable Scorecards
            </h2>
            {data?.timeline && data.timeline.length > 0 ? (
              <div className="space-y-3">
                {data.timeline.map((row) => (
                  <div
                    key={row.session_id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-inset p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#FAF8F5]">{row.title}</p>
                      <p className="text-xs text-slate-400 capitalize">
                        {row.date} • {row.mode.replace("_", " ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="font-mono text-slate-300">Tech: {row.technical}</span>
                      <span className="font-mono text-slate-300">Comm: {row.communication}</span>
                      <span className="font-mono font-bold text-emerald-400">
                        {row.overall}/100
                      </span>
                      <Link
                        to={`/replay/${row.session_id}`}
                        className="rounded-lg border border-white/[0.12] bg-black/30 px-3 py-1.5 font-medium text-slate-200 hover:border-amber-400/40"
                      >
                        Replay
                      </Link>
                      <button
                        onClick={() => downloadPdf(row.session_id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-black/30 px-3 py-1.5 font-medium text-slate-200 hover:border-amber-400/40"
                      >
                        <Download className="h-3.5 w-3.5 accent-text" />
                        PDF
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/[0.1] bg-inset/60 p-8 text-center text-sm text-slate-400">
                Complete an interview session to view analytics trends and download PDF reports.
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="glass-card p-6">
              <h2 className="text-base font-semibold text-[#FAF8F5] flex items-center gap-2 mb-3">
                <Layers className="h-4 w-4 accent-text" />
                Modes &amp; Difficulty
              </h2>
              <div className="space-y-2 text-xs">
                {data?.mode_breakdown.map((m) => (
                  <div key={m.mode} className="flex justify-between text-slate-300 capitalize">
                    <span>{m.mode.replace("_", " ")}</span>
                    <span className="font-mono text-[#FAF8F5]">{m.count}</span>
                  </div>
                ))}
                {data?.difficulty_breakdown.map((d) => (
                  <div key={d.difficulty} className="flex justify-between text-slate-400 capitalize">
                    <span>Difficulty: {d.difficulty}</span>
                    <span className="font-mono text-slate-200">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card p-6">
              <h2 className="text-base font-semibold text-[#FAF8F5] flex items-center gap-2 mb-3">
                <BarChart3 className="h-4 w-4 accent-text" />
                Recurring Weak Topics
              </h2>
              {data?.top_weak_topics && data.top_weak_topics.length > 0 ? (
                <div className="space-y-2 text-xs">
                  {data.top_weak_topics.map((t) => (
                    <div
                      key={t.topic}
                      className="flex items-center justify-between rounded-lg bg-inset px-3 py-2 border border-white/[0.08]"
                    >
                      <span className="text-slate-200">{t.topic}</span>
                      <span className="font-mono text-amber-300">{t.occurrences}x</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No recurring gaps recorded yet.</p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
