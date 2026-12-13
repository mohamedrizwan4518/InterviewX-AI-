import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Clock, Code2, Play, Sparkles, Terminal } from "lucide-react";
import { api } from "../services/api";

interface CodingProblem {
  slug: string;
  title: string;
  difficulty: string;
  description: string;
  starter_code: Record<string, string>;
}

interface ExecResult {
  language: string;
  stdout: string;
  stderr: string;
  exit_code: number;
  execution_ms: number;
  passed_count: number;
  total_tests: number;
  test_results: Array<{
    index: number;
    passed: boolean;
    input: string;
    expected: string;
    actual: string;
    error?: string;
  }>;
  ai_review?: string | null;
}

const MONACO_LANG_MAP: Record<string, string> = {
  python: "python",
  javascript: "javascript",
  java: "java",
  cpp: "cpp",
  sql: "sql",
};

export function CodingStudioPanel({ sessionId }: { sessionId?: string }) {
  const { data: problems = [] } = useQuery<CodingProblem[]>({
    queryKey: ["coding-problems"],
    queryFn: async () => (await api.get("/coding/problems")).data,
  });

  const { data: sandboxHealth } = useQuery<{ online: boolean; message?: string }>({
    queryKey: ["sandbox-health"],
    queryFn: async () => (await api.get("/coding/sandbox-health")).data,
    refetchInterval: 15000,
  });

  const [selectedSlug, setSelectedSlug] = useState("two-sum-stream");
  const [language, setLanguage] = useState<"python" | "javascript" | "java" | "cpp" | "sql">("python");
  const [code, setCode] = useState("");
  const [stdin, setStdin] = useState("2 7 11 15\n9\n");
  const [codingSec, setCodingSec] = useState(0);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ExecResult | null>(null);

  const activeProblem = problems.find((p) => p.slug === selectedSlug) ?? problems[0];

  useEffect(() => {
    if (activeProblem) {
      setCode(activeProblem.starter_code[language] ?? "");
    }
  }, [activeProblem, language]);

  useEffect(() => {
    const id = window.setInterval(() => setCodingSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const runCode = async (requestAiReview: boolean) => {
    setRunning(true);
    setError("");
    try {
      const { data } = await api.post<ExecResult>("/coding/execute", {
        session_id: sessionId,
        problem_slug: selectedSlug,
        language,
        code,
        stdin,
        request_ai_review: requestAiReview,
      });
      setResult(data);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        "Code execution request failed.";
      setError(msg);
    } finally {
      setRunning(false);
    }
  };

  const mins = Math.floor(codingSec / 60).toString().padStart(2, "0");
  const secs = (codingSec % 60).toString().padStart(2, "0");

  return (
    <div className="flex h-full flex-col rounded-2xl border border-white/[0.08] bg-canvas overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-inset px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2.5">
          <Code2 className="h-4 w-4 accent-text" />
          <span className="font-semibold text-[#FAF8F5]">Live Coding Studio</span>
          <select
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="rounded-lg border border-white/[0.12] bg-canvas px-2.5 py-1 text-xs text-slate-200 focus:outline-none"
          >
            {problems.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.title} ({p.difficulty})
              </option>
            ))}
          </select>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as typeof language)}
            className="rounded-lg border border-white/[0.12] bg-canvas px-2.5 py-1 text-xs text-slate-200 focus:outline-none"
          >
            <option value="python">Python</option>
            <option value="javascript">JavaScript</option>
            <option value="java">Java</option>
            <option value="cpp">C++</option>
            <option value="sql">SQL</option>
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              sandboxHealth?.online
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-amber-500/15 text-amber-300"
            }`}
          >
            {sandboxHealth?.online ? "Isolated Sandbox Online" : "Sandbox Offline"}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-slate-300">
            <Clock className="h-3.5 w-3.5 accent-text" />
            {mins}:{secs}
          </span>
        </div>
      </div>

      {/* Problem Description */}
      {activeProblem && (
        <div className="border-b border-white/[0.08] bg-inset/70 px-4 py-2.5 text-xs text-slate-300">
          <span className="font-semibold text-[#FAF8F5] mr-2">{activeProblem.title}:</span>
          {activeProblem.description}
        </div>
      )}

      {/* Monaco Editor */}
      <div className="flex-1 min-h-[220px]">
        <Editor
          height="100%"
          language={MONACO_LANG_MAP[language]}
          theme="vs-dark"
          value={code}
          onChange={(val) => setCode(val ?? "")}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </div>

      {/* Actions & Output */}
      <div className="border-t border-white/[0.08] bg-inset p-3 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <textarea
            rows={2}
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            placeholder="Custom stdin..."
            className="flex-1 min-w-[160px] resize-none rounded-lg border border-white/[0.12] bg-canvas px-3 py-1.5 font-mono text-xs text-slate-200 focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={() => runCode(false)}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-black/35 px-3 py-1.5 font-semibold text-[#FAF8F5] hover:border-amber-400/40 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-emerald-400" />
              {running ? "Running..." : "Run & Test"}
            </button>
            <button
              onClick={() => runCode(true)}
              disabled={running}
              className="btn-executive inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Submit &amp; AI Complexity Review
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-2 text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="rounded-xl border border-white/[0.08] bg-canvas p-3 space-y-2 max-h-40 overflow-y-auto">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                <Terminal className="h-3.5 w-3.5 accent-text" />
                Output ({result.execution_ms}ms)
              </span>
              {result.total_tests > 0 && (
                <span
                  className={`font-semibold ${
                    result.passed_count === result.total_tests ? "text-emerald-400" : "text-amber-300"
                  }`}
                >
                  Tests Passed: {result.passed_count}/{result.total_tests}
                </span>
              )}
            </div>
            {result.stdout && (
              <pre className="font-mono text-[11px] text-emerald-300 whitespace-pre-wrap">{result.stdout}</pre>
            )}
            {result.stderr && (
              <pre className="font-mono text-[11px] text-red-300 whitespace-pre-wrap">{result.stderr}</pre>
            )}
            {result.test_results.map((tc) => (
              <div key={tc.index} className="flex items-center justify-between text-[11px] border-t border-white/[0.08] pt-1">
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className={`h-3 w-3 ${tc.passed ? "text-emerald-400" : "text-red-400"}`}
                  />
                  Case {tc.index}: expected <code className="text-slate-300">{tc.expected}</code>
                </span>
                <span className="font-mono text-slate-400">got {tc.actual || "(empty)"}</span>
              </div>
            ))}
            {result.ai_review && (
              <div className="border-t border-white/[0.08] pt-2 text-[11px] text-amber-100">
                <span className="font-semibold accent-text">AI Complexity Review: </span>
                {result.ai_review}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
