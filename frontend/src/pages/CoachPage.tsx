import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CalendarCheck, CheckCircle2, Compass, Sparkles } from "lucide-react";
import { useState } from "react";
import { Navbar } from "../components/Navbar";
import { api } from "../services/api";

interface RoadmapResponse {
  has_plan: boolean;
  plan: {
    id: string;
    target_role: string;
    weak_topics: string[];
    daily_tasks: Array<{ day: string; task: string; focus: string }>;
    weekly_roadmap: Array<{ week: string; milestone: string; practice_goal: string }>;
    recommended_roles: string[];
    resume_tips: string[];
    created_at: string;
  } | null;
}

export function CoachPage() {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");

  const { data } = useQuery<RoadmapResponse>({
    queryKey: ["career-roadmap"],
    queryFn: async () => (await api.get("/coach/roadmap")).data,
  });

  const generateMutation = useMutation({
    mutationFn: async () => (await api.post("/coach/generate")).data,
    onSuccess: () => {
      setError("");
      queryClient.invalidateQueries({ queryKey: ["career-roadmap"] });
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Could not generate roadmap.";
      setError(msg);
    },
  });

  const plan = data?.plan;

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
              Personal AI Career Coach
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white">
              Learning Roadmap &amp; Skill Gap Coaching
            </h1>
          </div>
          <button
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-400 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {generateMutation.isPending ? "Generating Plan..." : "Generate Personalized Roadmap"}
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {plan ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="glass-card p-6">
                <h2 className="text-base font-semibold text-white flex items-center gap-2 mb-4">
                  <CalendarCheck className="h-4 w-4 text-brand-400" />
                  Daily Preparation Tasks ({plan.target_role})
                </h2>
                <div className="space-y-3">
                  {plan.daily_tasks.map((t, i) => (
                    <div key={i} className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 text-xs">
                      <span className="font-semibold text-brand-300">{t.day} • {t.focus}</span>
                      <p className="mt-1 text-slate-200">{t.task}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card p-6">
                <h2 className="text-base font-semibold text-white flex items-center gap-2 mb-4">
                  <Compass className="h-4 w-4 text-brand-400" />
                  Weekly Progress Milestones
                </h2>
                <div className="space-y-3">
                  {plan.weekly_roadmap.map((w, i) => (
                    <div key={i} className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 text-xs">
                      <span className="font-semibold text-emerald-300">{w.week}: {w.milestone}</span>
                      <p className="mt-1 text-slate-300">{w.practice_goal}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="glass-card p-6">
                <h2 className="text-base font-semibold text-white mb-3">Weak Topics to Prioritize</h2>
                <div className="flex flex-wrap gap-2">
                  {plan.weak_topics.map((t) => (
                    <span
                      key={t}
                      className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="glass-card p-6">
                <h2 className="text-base font-semibold text-white mb-3">Resume Improvement Tips</h2>
                <ul className="space-y-2 text-xs text-slate-300">
                  {plan.resume_tips.map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="glass-card p-6">
                <h2 className="text-base font-semibold text-white mb-3">Recommended Roles</h2>
                <div className="flex flex-wrap gap-2">
                  {plan.recommended_roles.map((r) => (
                    <span
                      key={r}
                      className="rounded-lg border border-brand-500/30 bg-brand-500/10 px-2.5 py-1 text-xs text-brand-300"
                    >
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-card p-10 text-center text-sm text-slate-400">
            Click <strong>Generate Personalized Roadmap</strong> above to analyze your resume and
            past interview performance into a structured daily &amp; weekly study plan.
          </div>
        )}
      </main>
    </div>
  );
}
