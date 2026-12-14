import { useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  Globe,
  HardDrive,
  Layers,
  Link2,
  Plus,
  Server,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api } from "../services/api";

export interface ArchNode {
  id: string;
  kind: string;
  label: string;
  specs: string;
  x: number;
  y: number;
}

export interface ArchEdge {
  id: string;
  source: string;
  target: string;
  protocol: string;
}

export interface ArchitectureReview {
  scalability_score: number;
  staff_verdict: string;
  strengths: string[];
  single_points_of_failure: string[];
  missing_components: string[];
  follow_up_questions: string[];
  provider: string;
}

const NODE_PALETTE: Array<{ kind: string; label: string; specs: string; color: string }> = [
  { kind: "cdn", label: "Edge CDN", specs: "Anycast TLS", color: "border-sky-400/50 bg-sky-500/15 text-sky-200" },
  { kind: "load_balancer", label: "Load Balancer", specs: "L7 / Health Checks", color: "border-cyan-400/50 bg-cyan-500/15 text-cyan-200" },
  { kind: "gateway", label: "API Gateway", specs: "JWT + Rate Limit", color: "border-indigo-400/50 bg-indigo-500/15 text-indigo-200" },
  { kind: "service", label: "Microservice", specs: "Stateless Pod x4", color: "border-purple-400/50 bg-purple-500/15 text-purple-200" },
  { kind: "cache", label: "Redis Cache", specs: "Cluster · <2ms", color: "border-rose-400/50 bg-rose-500/15 text-rose-200" },
  { kind: "database", label: "PostgreSQL", specs: "Primary + Read Replica", color: "border-emerald-400/50 bg-emerald-500/15 text-emerald-200" },
  { kind: "vector_db", label: "Qdrant Vector DB", specs: "HNSW Embeddings", color: "border-teal-400/50 bg-teal-500/15 text-teal-200" },
  { kind: "queue", label: "Kafka / SQS Queue", specs: "Async Event Stream", color: "border-amber-400/50 bg-amber-500/15 text-amber-200" },
  { kind: "llm", label: "LLM & Avatar Router", specs: "Streaming WebRTC", color: "border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200" },
];

export const STARTER_BLUEPRINTS: Record<
  string,
  { title: string; nodes: ArchNode[]; edges: ArchEdge[]; notes: string }
> = {
  interview_gateway: {
    title: "Real-Time AI Video Interview Gateway (10k Concurrent Rooms)",
    nodes: [
      { id: "n1", kind: "cdn", label: "Edge CDN", specs: "Global Static + TLS", x: 30, y: 120 },
      { id: "n2", kind: "gateway", label: "WebSocket Gateway", specs: "Sticky Session Auth", x: 215, y: 120 },
      { id: "n3", kind: "service", label: "Interview Orchestrator", specs: "FastAPI Pods x6", x: 420, y: 45 },
      { id: "n4", kind: "cache", label: "Redis Session State", specs: "PubSub + Ephemeral Turn", x: 420, y: 215 },
      { id: "n5", kind: "llm", label: "Gemini + Tavus Stream", specs: "Sub-200ms Barge-In", x: 640, y: 45 },
      { id: "n6", kind: "database", label: "PostgreSQL", specs: "Primary + Replica", x: 640, y: 215 },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2", protocol: "WSS" },
      { id: "e2", source: "n2", target: "n3", protocol: "gRPC" },
      { id: "e3", source: "n3", target: "n4", protocol: "RESP" },
      { id: "e4", source: "n3", target: "n5", protocol: "WebRTC" },
      { id: "e5", source: "n3", target: "n6", protocol: "SQL" },
    ],
    notes: "Redis buffers turn transcripts and VAD state before async batch persistence into PostgreSQL.",
  },
  rate_limiter: {
    title: "Distributed API Rate Limiter (100k RPS)",
    nodes: [
      { id: "r1", kind: "load_balancer", label: "Anycast L7 LB", specs: "GeoDNS", x: 45, y: 130 },
      { id: "r2", kind: "gateway", label: "Edge Gateways", specs: "Token Bucket Lua", x: 255, y: 130 },
      { id: "r3", kind: "cache", label: "Redis Cluster", specs: "Sliding Window Atomic", x: 485, y: 55 },
      { id: "r4", kind: "service", label: "Core Backend Pool", specs: "Autoscale K8s", x: 485, y: 210 },
      { id: "r5", kind: "queue", label: "Kafka Telemetry", specs: "Async Quota Audit", x: 700, y: 130 },
    ],
    edges: [
      { id: "re1", source: "r1", target: "r2", protocol: "HTTPS" },
      { id: "re2", source: "r2", target: "r3", protocol: "Lua" },
      { id: "re3", source: "r2", target: "r4", protocol: "gRPC" },
      { id: "re4", source: "r4", target: "r5", protocol: "Async" },
    ],
    notes: "Atomic Redis Lua scripts prevent race conditions under burst concurrency; fail-open fallback protects uptime.",
  },
  rag_pipeline: {
    title: "Enterprise Resume RAG & Semantic Search",
    nodes: [
      { id: "g1", kind: "gateway", label: "Upload API Gateway", specs: "PDF/DOCX Antivirus", x: 35, y: 130 },
      { id: "g2", kind: "queue", label: "Ingestion Queue", specs: "Retry DLQ", x: 235, y: 130 },
      { id: "g3", kind: "service", label: "Embedding Worker", specs: "PyMuPDF + Chunker", x: 440, y: 130 },
      { id: "g4", kind: "vector_db", label: "Qdrant Cluster", specs: "Cosine Top-K", x: 660, y: 55 },
      { id: "g5", kind: "database", label: "Metadata Postgres", specs: "ACL + Ownership", x: 660, y: 215 },
    ],
    edges: [
      { id: "ge1", source: "g1", target: "g2", protocol: "Async" },
      { id: "ge2", source: "g2", target: "g3", protocol: "Worker" },
      { id: "ge3", source: "g3", target: "g4", protocol: "gRPC" },
      { id: "ge4", source: "g3", target: "g5", protocol: "SQL" },
    ],
    notes: "Document parsing stays off the hot interview thread via background worker queues.",
  },
};

function renderKindIcon(kind: string) {
  switch (kind) {
    case "cdn":
      return <Globe className="h-3.5 w-3.5" />;
    case "load_balancer":
      return <Layers className="h-3.5 w-3.5" />;
    case "gateway":
      return <Shield className="h-3.5 w-3.5" />;
    case "cache":
      return <Cpu className="h-3.5 w-3.5" />;
    case "database":
      return <Database className="h-3.5 w-3.5" />;
    case "vector_db":
      return <HardDrive className="h-3.5 w-3.5" />;
    case "llm":
      return <Bot className="h-3.5 w-3.5" />;
    default:
      return <Server className="h-3.5 w-3.5" />;
  }
}

export function SystemDesignCanvas({
  compact = false,
  initialBlueprint = "interview_gateway",
}: {
  compact?: boolean;
  initialBlueprint?: keyof typeof STARTER_BLUEPRINTS;
}) {
  const starter = STARTER_BLUEPRINTS[initialBlueprint];
  const [promptTitle, setPromptTitle] = useState(starter.title);
  const [nodes, setNodes] = useState<ArchNode[]>(starter.nodes);
  const [edges, setEdges] = useState<ArchEdge[]>(starter.edges);
  const [notes, setNotes] = useState(starter.notes);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const [protocol, setProtocol] = useState("HTTPS");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [review, setReview] = useState<ArchitectureReview | null>(null);
  const [reviewing, setReviewing] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  const loadBlueprint = (key: keyof typeof STARTER_BLUEPRINTS) => {
    const bp = STARTER_BLUEPRINTS[key];
    setPromptTitle(bp.title);
    setNodes(bp.nodes.map((n) => ({ ...n })));
    setEdges(bp.edges.map((e) => ({ ...e })));
    setNotes(bp.notes);
    setConnectFrom(null);
    setReview(null);
  };

  const addNode = (item: (typeof NODE_PALETTE)[number]) => {
    const id = `n-${Date.now().toString(36)}-${Math.floor(Math.random() * 99)}`;
    setNodes((prev) => [
      ...prev,
      {
        id,
        kind: item.kind,
        label: item.label,
        specs: item.specs,
        x: 60 + ((prev.length * 42) % 440),
        y: 50 + ((prev.length * 36) % 190),
      },
    ]);
  };

  const handleNodeClick = (nodeId: string) => {
    if (connectFrom === null) return;
    if (connectFrom === nodeId) {
      setConnectFrom(null);
      return;
    }
    const exists = edges.some((e) => e.source === connectFrom && e.target === nodeId);
    if (!exists) {
      setEdges((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, source: connectFrom, target: nodeId, protocol },
      ]);
    }
    setConnectFrom(null);
  };

  const handlePointerDown = (e: React.PointerEvent, node: ArchNode) => {
    if (connectFrom !== null) {
      e.stopPropagation();
      handleNodeClick(node.id);
      return;
    }
    if (!boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    dragOffsetRef.current = {
      x: e.clientX - rect.left - node.x,
      y: e.clientY - rect.top - node.y,
    };
    setDraggingId(node.id);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingId || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const nx = Math.max(8, Math.min(rect.width - 172, e.clientX - rect.left - dragOffsetRef.current.x));
    const ny = Math.max(8, Math.min(rect.height - 64, e.clientY - rect.top - dragOffsetRef.current.y));
    setNodes((prev) => prev.map((n) => (n.id === draggingId ? { ...n, x: nx, y: ny } : n)));
  };

  const handleReview = async () => {
    setReviewing(true);
    try {
      const { data } = await api.post<ArchitectureReview>("/architecture/review", {
        prompt_title: promptTitle,
        nodes,
        edges,
        notes,
      });
      setReview(data);
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar & Component Palette */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(STARTER_BLUEPRINTS) as Array<keyof typeof STARTER_BLUEPRINTS>).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => loadBlueprint(k)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                promptTitle === STARTER_BLUEPRINTS[k].title
                  ? "accent-pill"
                  : "border border-white/[0.1] bg-inset text-slate-300 hover:text-white"
              }`}
            >
              {k === "interview_gateway"
                ? "AI Video Gateway"
                : k === "rate_limiter"
                ? "100k RPS Rate Limiter"
                : "Resume RAG Pipeline"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={protocol}
            onChange={(e) => setProtocol(e.target.value)}
            aria-label="Edge Protocol"
            className="rounded-lg border border-white/[0.12] bg-inset px-2 py-1 text-[11px] text-slate-200"
          >
            {["HTTPS", "gRPC", "WSS", "WebRTC", "SQL", "RESP", "Async"].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setConnectFrom((c) => (c === null ? "__pick_source__" : null))}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              connectFrom !== null
                ? "bg-amber-500 text-slate-950"
                : "border border-white/[0.12] bg-inset text-slate-200 hover:border-sky-400/50"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            {connectFrom === "__pick_source__"
              ? "Click Source Node..."
              : connectFrom
              ? "Click Target Node..."
              : "Connect Nodes"}
          </button>
          <button
            type="button"
            onClick={() => {
              setNodes([]);
              setEdges([]);
              setReview(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </button>
        </div>
      </div>

      {/* Add Component Strip */}
      <div className="flex flex-wrap gap-1.5">
        {NODE_PALETTE.map((item) => (
          <button
            key={item.kind}
            type="button"
            onClick={() => addNode(item)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium hover:brightness-110 transition ${item.color}`}
          >
            <Plus className="h-3 w-3" />
            {item.label}
          </button>
        ))}
      </div>

      {/* Interactive Drag + SVG Edge Board */}
      <div
        ref={boardRef}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDraggingId(null)}
        onPointerLeave={() => setDraggingId(null)}
        className={`relative w-full ${
          compact ? "h-[300px]" : "h-[380px]"
        } rounded-2xl border border-white/[0.12] bg-inset overflow-hidden select-none`}
        style={{
          backgroundImage:
            "radial-gradient(rgba(148, 163, 184, 0.16) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      >
        <svg className="absolute inset-0 h-full w-full pointer-events-none">
          <defs>
            <marker
              id="arch-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="#38bdf8" />
            </marker>
          </defs>
          {edges.map((edge) => {
            const src = nodes.find((n) => n.id === edge.source);
            const dst = nodes.find((n) => n.id === edge.target);
            if (!src || !dst) return null;
            const x1 = src.x + 82;
            const y1 = src.y + 26;
            const x2 = dst.x + 82;
            const y2 = dst.y + 26;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            return (
              <g key={edge.id}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#38bdf8"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  markerEnd="url(#arch-arrow)"
                />
                <rect x={mx - 22} y={my - 9} width="44" height="16" rx="5" fill="#090d24" />
                <text
                  x={mx}
                  y={my + 3}
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {edge.protocol}
                </text>
              </g>
            );
          })}
        </svg>

        {nodes.map((node) => {
          const pal = NODE_PALETTE.find((p) => p.kind === node.kind) ?? NODE_PALETTE[3];
          const isSource = connectFrom === node.id;
          return (
            <div
              key={node.id}
              onPointerDown={(e) => {
                if (connectFrom === "__pick_source__") {
                  e.stopPropagation();
                  setConnectFrom(node.id);
                  return;
                }
                handlePointerDown(e, node);
              }}
              style={{ left: node.x, top: node.y }}
              className={`absolute w-[164px] cursor-grab active:cursor-grabbing rounded-xl border px-3 py-2 shadow-lg backdrop-blur-md transition-shadow ${
                pal.color
              } ${isSource ? "ring-2 ring-amber-400" : ""}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold truncate">
                  {renderKindIcon(node.kind)}
                  {node.label}
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    setNodes((p) => p.filter((x) => x.id !== node.id));
                    setEdges((p) => p.filter((e) => e.source !== node.id && e.target !== node.id));
                  }}
                  className="text-white/50 hover:text-rose-300 text-[10px]"
                  title="Remove node"
                >
                  ×
                </button>
              </div>
              <p className="text-[10px] opacity-80 truncate mt-0.5 font-mono">{node.specs}</p>
            </div>
          );
        })}

        {nodes.length === 0 && (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            Click components above to add them onto your architecture canvas.
          </div>
        )}
      </div>

      {/* Trade-off Notes + AI Staff Review */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-9">
          <label className="text-[11px] font-mono text-slate-400 block mb-1">
            Architecture Trade-Off &amp; Capacity Notes
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Explain caching strategy, sharding key, failover, and p99 latency targets..."
            className="w-full rounded-xl border border-white/[0.12] bg-inset px-3.5 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
          />
        </div>
        <button
          type="button"
          disabled={reviewing}
          onClick={handleReview}
          className="md:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl btn-executive py-2.5 px-4 text-xs disabled:opacity-60"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {reviewing ? "Reviewing..." : "AI Staff Review"}
        </button>
      </div>

      {review && (
        <div className="rounded-2xl studio-surface-accent p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider accent-text">
                Staff Architect Verdict ({review.provider})
              </span>
              <p className="mt-0.5 text-slate-100 font-medium">{review.staff_verdict}</p>
            </div>
            <span className="font-mono text-xl font-extrabold text-emerald-400">
              {review.scalability_score}/100
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl bg-inset p-3 border border-emerald-500/20">
              <p className="font-semibold text-emerald-300 flex items-center gap-1 mb-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> Strengths
              </p>
              <ul className="space-y-1 text-slate-300">
                {review.strengths.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-inset p-3 border border-amber-500/20">
              <p className="font-semibold text-amber-300 flex items-center gap-1 mb-1.5">
                <AlertTriangle className="h-3.5 w-3.5" /> SPOFs &amp; Gaps
              </p>
              <ul className="space-y-1 text-slate-300">
                {[...review.single_points_of_failure, ...review.missing_components]
                  .slice(0, 4)
                  .map((w) => (
                    <li key={w}>• {w}</li>
                  ))}
              </ul>
            </div>
            <div className="rounded-xl bg-inset p-3 border border-sky-500/20">
              <p className="font-semibold text-sky-300 mb-1.5">Follow-Up Probes</p>
              <ul className="space-y-1 text-slate-300">
                {review.follow_up_questions.map((q) => (
                  <li key={q}>• {q}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
