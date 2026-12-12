import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Film,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { api } from "../services/api";

interface ReplayData {
  session: {
    id: string;
    title: string;
    interview_mode: string;
    difficulty: string;
    language: string;
    company_name: string | null;
    status: string;
    recording_consent: boolean;
    overall_score: number | null;
    created_at: string;
  };
  has_recording: boolean;
  recording_meta: {
    mime_type: string;
    size_bytes: number;
    retention_days: number;
    created_at: string;
  } | null;
  transcripts: Array<{
    id: string;
    speaker_type: string;
    speaker_name: string;
    text: string;
    timestamp_ms: number;
    was_interrupted: boolean;
  }>;
  evaluation: {
    overall_score: number;
    technical_score: number;
    communication_score: number;
    relevance_score: number;
    problem_solving_score: number;
    project_understanding_score: number;
    strengths: string[];
    weaknesses: string[];
    missing_concepts: string[];
    recommended_topics: string[];
    summary: string;
  } | null;
}

export function ReplayPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, isLoading } = useQuery<ReplayData>({
    queryKey: ["interview-replay", sessionId],
    queryFn: async () => (await api.get(`/interviews/${sessionId}/replay`)).data,
    enabled: Boolean(sessionId),
  });

  useEffect(() => {
    if (!data?.has_recording || !sessionId) {
      setVideoUrl(null);
      return;
    }
    let objectUrl: string | null = null;
    api
      .get(`/interviews/${sessionId}/recording`, { responseType: "blob" })
      .then((res) => {
        objectUrl = URL.createObjectURL(res.data);
        setVideoUrl(objectUrl);
      })
      .catch(() => setVideoUrl(null));
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [data?.has_recording, sessionId]);

  const handleDeleteRecording = async () => {
    if (!sessionId) return;
    setDeleting(true);
    try {
      await api.delete(`/interviews/${sessionId}/recording`);
      setVideoUrl(null);
      queryClient.invalidateQueries({ queryKey: ["interview-replay", sessionId] });
    } finally {
      setDeleting(false);
    }
  };

  const downloadPdf = async () => {
    if (!sessionId) return;
    const resp = await api.get(`/analytics/sessions/${sessionId}/report.pdf`, {
      responseType: "blob",
    });
    const url = URL.createObjectURL(new Blob([resp.data], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `interviewx-report-${sessionId.slice(0, 8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatMs = (ms: number) => {
    const total = Math.floor(ms / 1000);
    const m = Math.floor(total / 60).toString().padStart(2, "0");
    const s = (total % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  if (isLoading || !data) {
    return (
      <div className="min-h-screen bg-navy-950 text-slate-300 flex items-center justify-center">
        Loading interview replay...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="rounded-lg border border-slate-700 bg-navy-900 p-2 text-slate-300 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
                Interview Replay &amp; Evaluation
              </p>
              <h1 className="text-xl font-bold text-white">{data.session.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={downloadPdf}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-navy-800"
            >
              <Download className="h-4 w-4 text-brand-400" />
              Download PDF Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Recording & Evaluation */}
          <div className="lg:col-span-7 space-y-6">
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Film className="h-4 w-4 text-brand-400" />
                  Session Recording
                </h2>
                {data.has_recording && (
                  <button
                    onClick={handleDeleteRecording}
                    disabled={deleting}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deleting ? "Deleting..." : "Delete Recording"}
                  </button>
                )}
              </div>

              {videoUrl ? (
                <div className="space-y-2">
                  <video src={videoUrl} controls className="w-full rounded-xl border border-slate-800 bg-black" />
                  {data.recording_meta && (
                    <p className="text-[11px] text-slate-400">
                      Retention Policy: {data.recording_meta.retention_days} days •{" "}
                      {(data.recording_meta.size_bytes / 1024).toFixed(1)} KB
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
                  {data.session.recording_consent
                    ? "No media recording file was captured or it has been deleted."
                    : "Recording was disabled (consent not enabled for this session). Full timestamped transcript and evaluation remain available."}
                </div>
              )}
            </div>

            {data.evaluation && (
              <div className="glass-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-white">Evaluation Summary</h2>
                  <span className="font-mono text-2xl font-bold text-emerald-400">
                    {data.evaluation.overall_score}/100
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{data.evaluation.summary}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  {[
                    ["Technical", data.evaluation.technical_score],
                    ["Communication", data.evaluation.communication_score],
                    ["Relevance", data.evaluation.relevance_score],
                    ["Problem Solving", data.evaluation.problem_solving_score],
                    ["Project Depth", data.evaluation.project_understanding_score],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="rounded-lg bg-navy-900 border border-slate-800 p-3">
                      <span className="text-slate-400 block">{k}</span>
                      <span className="font-mono font-bold text-white">{v}/100</span>
                    </div>
                  ))}
                </div>
                {data.evaluation.strengths.length > 0 && (
                  <div className="pt-2">
                    <h3 className="text-xs font-semibold text-emerald-400 mb-1.5">Strengths</h3>
                    <ul className="space-y-1 text-xs text-slate-300">
                      {data.evaluation.strengths.map((s) => (
                        <li key={s} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Timestamped Transcript */}
          <div className="lg:col-span-5 glass-card p-6 flex flex-col max-h-[760px]">
            <h2 className="text-base font-semibold text-white flex items-center gap-2 mb-4">
              <MessageSquare className="h-4 w-4 text-brand-400" />
              Timestamped Transcript
            </h2>
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {data.transcripts.length === 0 ? (
                <p className="text-xs text-slate-400">No transcript entries recorded.</p>
              ) : (
                data.transcripts.map((t) => (
                  <div
                    key={t.id}
                    className={`rounded-xl border p-3 text-xs ${
                      t.speaker_type === "ai_interviewer"
                        ? "bg-navy-850 border-slate-800"
                        : "bg-charcoal-800 border-slate-700/70"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`font-semibold ${
                          t.speaker_type === "ai_interviewer" ? "text-brand-300" : "text-emerald-300"
                        }`}
                      >
                        {t.speaker_name}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {formatMs(t.timestamp_ms)}
                      </span>
                    </div>
                    <p className="text-slate-200 leading-relaxed">{t.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
