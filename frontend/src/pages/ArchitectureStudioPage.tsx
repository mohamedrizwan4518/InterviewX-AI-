import { Layers, Sparkles } from "lucide-react";
import { Navbar } from "../components/Navbar";
import { SystemDesignCanvas } from "../components/SystemDesignCanvas";

export function ArchitectureStudioPage() {
  return (
    <div className="min-h-screen bg-canvas text-[#FAF8F5]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="studio-surface-accent rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest accent-text inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              Interactive System Design Lab
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white">
              Drag-and-Connect Architecture Studio + Staff AI Review
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-2xl">
              Arrange distributed components, wire protocol edges (`gRPC`, `WSS`, `WebRTC`, `RESP`),
              document trade-offs, and get real-time bottleneck &amp; SPOF analysis.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl accent-pill px-3.5 py-2 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            Also Embedded in Live Interview Rooms
          </span>
        </div>

        <section className="glass-card p-6">
          <SystemDesignCanvas />
        </section>
      </main>
    </div>
  );
}
