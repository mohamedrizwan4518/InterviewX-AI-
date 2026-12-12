import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Brain,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Code2,
  FileSearch,
  Globe,
  Layers,
  Mic,
  Shield,
  Sparkles,
  Users,
  Video,
} from "lucide-react";
import { Navbar } from "../components/Navbar";
import { TRANSLATIONS } from "../i18n/translations";
import { useUiStore } from "../stores/uiStore";

const INTERVIEW_TYPES = [
  "HR Interview",
  "Technical Interview",
  "Managerial Interview",
  "Resume-Based Interview",
  "Project-Based Interview",
  "Company-Specific Interview",
  "Coding Interview",
  "System Design Interview",
  "Stress Interview",
  "Panel Interview",
  "Group Discussion",
  "Case Study Interview",
  "Final HR Interview",
  "Complete Recruitment Simulation",
];

const AI_INTERVIEWERS = [
  {
    name: "Marcus Vance (AI)",
    role: "Principal HR Manager",
    gender: "Male Presentation",
    accent: "North American",
    style: "Structured STAR & Behavioral",
    focus: "Leadership, communication clarity, salary alignment, and conflict management.",
  },
  {
    name: "David Chen (AI)",
    role: "Senior Technical Engineer",
    gender: "Male Presentation",
    accent: "North American",
    style: "Deep Technical & Complexity",
    focus: "Algorithms, distributed systems, SQL indexing, and live coding analysis.",
  },
  {
    name: "Arjun Mehta (AI)",
    role: "Engineering Manager",
    gender: "Male Presentation",
    accent: "Indian English",
    style: "Architecture Pressure-Testing",
    focus: "System design trade-offs, production failures, and execution ownership.",
  },
  {
    name: "Elena Rostova (AI)",
    role: "Senior HR Business Partner",
    gender: "Female Presentation",
    accent: "North American",
    style: "Empathetic Conversational",
    focus: "Career motivation, teamwork dynamics, and executive communication.",
  },
  {
    name: "Priya Nair (AI)",
    role: "Staff Technical Engineer",
    gender: "Female Presentation",
    accent: "Neutral International",
    style: "Applied Architecture & AI/ML",
    focus: "Python backends, machine learning pipelines, and resume cross-questioning.",
  },
  {
    name: "Claire Bennett (AI)",
    role: "Director / Hiring Manager",
    gender: "Female Presentation",
    accent: "British English",
    style: "Final Bar & Case Study",
    focus: "Product judgment, decision-making under ambiguity, and role suitability.",
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote:
      "The adaptive cross-questioning caught a shallow explanation in my distributed caching project and forced me to defend my consistency model—exactly what happened in my actual loop.",
    name: "Sample Candidate A — Software Engineer",
    context: "Sample Demonstration Feedback • Backend Systems Track",
  },
  {
    quote:
      "Having a realistic Teams-style video room with natural barge-in interruption practice made live remote interviews feel routine instead of intimidating.",
    name: "Sample Candidate B — AI/ML Engineer",
    context: "Sample Demonstration Feedback • Applied AI Track",
  },
  {
    quote:
      "Comparing my resume directly against the job description showed three missing cloud skills before I applied, and the structured rubric broke down where my answers lacked metrics.",
    name: "Sample Candidate C — Engineering Lead",
    context: "Sample Demonstration Feedback • Managerial Track",
  },
];

const FAQS = [
  {
    q: "Are the interviewers real humans or prerecorded videos?",
    a: "Neither. Every interviewer is clearly identified as AI-generated and powered by real-time conversational AI paired with live photorealistic WebRTC streaming avatar providers (Tavus CVI, HeyGen LiveAvatar, or Simli). Responses are generated dynamically from your spoken answers and resume.",
  },
  {
    q: "Can I interrupt the AI interviewer mid-sentence like in a real meeting?",
    a: "Yes. InterviewX AI includes Voice Activity Detection (VAD) and explicit barge-in interruption handling over WebSockets and WebRTC so the AI interviewer yields the floor when you begin speaking.",
  },
  {
    q: "How does InterviewX AI protect my resume and interview recordings?",
    a: "Recording is strictly opt-in with explicit consent. Your resumes and transcripts are scoped to your authenticated account, API keys never touch the browser, and you can delete uploaded resumes or recordings at any time.",
  },
  {
    q: "Are company-specific templates official or leaked questions?",
    a: "No. Company templates (Google, Microsoft, Amazon, IBM, JPMorgan Chase, etc.) are practice simulations built from publicly known interview competencies and job-description alignment—never confidential or leaked questions.",
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const language = useUiStore((s) => s.language);
  const t = TRANSLATIONS[language];

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100">
      {/* 1. Navigation Bar */}
      <Navbar />

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/70 pt-20 pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mx-auto max-w-4xl text-center"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-navy-900/90 px-4 py-1.5 text-xs font-medium text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-brand-400" />
              Enterprise AI Video Interview Platform • Real-Time WebRTC & Adaptive Memory
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.08]">
              {t.heroTitlePrefix}{" "}
              <span className="text-brand-400">{t.heroTitleHighlight}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300 leading-relaxed">
              {t.heroSubtitle}
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-semibold text-white hover:bg-brand-400 transition-colors shadow-xl shadow-brand-500/20"
              >
                {t.ctaStart}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-900 px-6 py-3.5 text-sm font-semibold text-slate-200 hover:bg-navy-800 transition-colors"
              >
                {t.ctaExplore}
              </a>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Clearly Disclosed AI Interviewers
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Live PDF/DOCX Resume Cross-Questioning
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Consent-Only Recording &amp; Privacy Controls
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. Realistic AI Interview Demonstration */}
      <section className="py-20 border-b border-slate-800/60 bg-navy-900/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
                Live Meeting Workspace Preview
              </p>
              <h2 className="mt-2 text-3xl font-bold text-white">
                Built Like Microsoft Teams &amp; Google Meet—Engineered for Assessment
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-navy-900 px-3 py-1.5 text-xs text-slate-300">
              <Shield className="h-3.5 w-3.5 text-brand-400" />
              Streamed via Tavus CVI / LiveAvatar / Simli WebRTC
            </span>
          </div>

          <div className="glass-card overflow-hidden shadow-2xl">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-charcoal-900/90 px-5 py-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="font-semibold text-white">
                  Senior Backend &amp; AI Systems Interview — Round 1
                </span>
                <span className="rounded bg-navy-800 px-2 py-0.5 text-slate-300">
                  Adaptive Intermediate
                </span>
              </div>
              <div className="flex items-center gap-4 font-mono text-slate-400">
                <span>18:42 / 30:00</span>
                <span className="text-emerald-400">WebRTC Connected • 24ms</span>
              </div>
            </div>

            {/* Stage + Transcript */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="relative lg:col-span-8 bg-navy-950 p-6 min-h-[340px] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-brand-400/30 bg-brand-500/10 px-2.5 py-1 text-xs font-medium text-brand-300">
                    <Video className="h-3.5 w-3.5" />
                    AI-Generated Photorealistic Interviewer • Priya Nair (AI)
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    Speaking • Lip-Sync Active
                  </span>
                </div>

                <div className="my-8 mx-auto max-w-lg rounded-2xl border border-slate-800 bg-navy-900/90 p-6 text-center">
                  <p className="text-sm font-medium text-slate-200">
                    &ldquo;You mentioned building an AI semantic firewall using TF-IDF similarity.
                    Why did you select TF-IDF over transformer sentence embeddings, and how does it
                    handle paraphrased prompt injection?&rdquo;
                  </p>
                  <p className="mt-3 text-xs text-slate-400">
                    Live WebRTC stream renders here when connected to your configured avatar
                    provider (Tavus CVI, HeyGen LiveAvatar, or Simli).
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <Mic className="h-4 w-4 text-brand-400" />
                    <span>VAD Barge-In Ready: speak anytime to interrupt</span>
                  </div>
                  <div className="rounded-lg border border-slate-700 bg-charcoal-900 px-3 py-1.5 text-slate-200">
                    Candidate PiP Camera Tile
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-800 bg-navy-900/70 p-5 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Live Conversation Transcript
                  </h3>
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="rounded-lg bg-navy-850 p-3 border border-slate-800">
                      <p className="font-semibold text-brand-300">Priya Nair (AI)</p>
                      <p className="mt-1 text-slate-300">
                        Welcome! I&apos;m Priya, an AI-generated staff engineer. Let&apos;s dive
                        into the AI firewall project on your resume.
                      </p>
                    </div>
                    <div className="rounded-lg bg-charcoal-800 p-3 border border-slate-700/60">
                      <p className="font-semibold text-emerald-300">Candidate</p>
                      <p className="mt-1 text-slate-200">
                        I implemented a low-latency inspection layer using TF-IDF cosine similarity
                        to block known semantic prompt attacks.
                      </p>
                    </div>
                    <div className="rounded-lg bg-navy-850 p-3 border border-brand-500/30">
                      <p className="font-semibold text-brand-300">Priya Nair (AI) • Follow-Up</p>
                      <p className="mt-1 text-slate-300">
                        Why TF-IDF over transformer embeddings, and what latency budget did you
                        target?
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Session Memory: 4 context facts</span>
                  <span>Difficulty: Adaptive ↑</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. How InterviewX AI Works */}
      <section id="how-it-works" className="py-20 border-b border-slate-800/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
              Workflow
            </p>
            <h2 className="mt-2 text-3xl font-bold text-white">How InterviewX AI Works</h2>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-4">
            {[
              {
                step: "01",
                title: "Upload Resume & Target JD",
                desc: "Parse PDF/DOCX resumes with PyMuPDF & python-docx, extract projects/skills, and compute job-description gaps.",
              },
              {
                step: "02",
                title: "Configure Room & AI Panel",
                desc: "Choose interview mode, company template, difficulty, language, and photorealistic AI interviewer.",
              },
              {
                step: "03",
                title: "Join Live WebRTC Interview",
                desc: "Converse naturally with real-time voice, VAD interruption handling, and live coding challenges.",
              },
              {
                step: "04",
                title: "Review Rubric & Coach Plan",
                desc: "Receive transparent scores across technical, communication, and project understanding plus a learning roadmap.",
              },
            ].map((item) => (
              <div key={item.step} className="glass-card p-6">
                <span className="font-mono text-xs font-semibold text-brand-400">{item.step}</span>
                <h3 className="mt-3 text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Features Overview */}
      <section id="features" className="py-20 border-b border-slate-800/60 bg-navy-900/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-bold text-white">
              Enterprise-Grade Interview Simulation
            </h2>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Video,
                title: "Photorealistic Streaming Avatars",
                desc: "Integrates Tavus CVI, HeyGen LiveAvatar, and Simli over WebRTC—never static images or cartoons.",
              },
              {
                icon: Brain,
                title: "Adaptive Cross-Questioning",
                desc: "Session-level conversational memory probes deeper into your exact architectural claims and escalates difficulty.",
              },
              {
                icon: FileSearch,
                title: "Resume & JD Intelligence",
                desc: "Extracts skills, projects, and experience from PDF/DOCX and identifies missing competencies per role.",
              },
              {
                icon: Code2,
                title: "Isolated Coding Studio",
                desc: "Monaco Editor with multi-language support and sandboxed execution separate from the main API server.",
              },
              {
                icon: Users,
                title: "Multi-Agent Interview Panel",
                desc: "Coordinated HR Manager, Technical Lead, Senior Engineer, and Hiring Manager agents sharing context.",
              },
              {
                icon: Globe,
                title: "Multilingual Support",
                desc: "Conduct interviews and receive rubric feedback across English, Tamil, Hindi, and provider-supported locales.",
              },
            ].map((feat) => (
              <div key={feat.title} className="glass-card p-6 hover:border-slate-700 transition-colors">
                <feat.icon className="h-6 w-6 text-brand-400" />
                <h3 className="mt-4 text-lg font-semibold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Interview Types */}
      <section className="py-20 border-b border-slate-800/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
                14 Specialized Modes
              </p>
              <h2 className="mt-2 text-3xl font-bold text-white">
                Every Corporate Round Covered
              </h2>
            </div>
            <p className="text-sm text-slate-400 max-w-md">
              Configure duration, difficulty, interviewer personality, language, and multi-round
              company templates.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {INTERVIEW_TYPES.map((mode) => (
              <div
                key={mode}
                className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-navy-900/70 px-4 py-3 text-sm font-medium text-slate-200"
              >
                <Layers className="h-4 w-4 shrink-0 text-brand-400" />
                <span>{mode}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Resume Intelligence Demonstration */}
      <section className="py-20 border-b border-slate-800/60 bg-navy-900/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
                Resume Intelligence Engine
              </p>
              <h2 className="mt-2 text-3xl font-bold text-white">
                Questions Derived Directly From Your Projects &amp; Answers
              </h2>
              <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                InterviewX AI parses every section of your PDF or DOCX resume and performs live
                cross-questioning on your real engineering choices—without relying on static
                question banks or falsely flagging unverified claims.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  Completeness scoring &amp; structured skill extraction
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  Job description comparison &amp; missing-skill identification
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  Deep architectural follow-ups on every technology mentioned
                </li>
              </ul>
            </div>

            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-semibold text-slate-400 uppercase">
                  Sample Cross-Questioning Trace
                </span>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">
                  Match: 84%
                </span>
              </div>
              <div className="space-y-3 text-sm">
                <div className="rounded-lg bg-navy-950 p-3 border border-slate-800">
                  <span className="text-xs font-semibold text-slate-400">Candidate Claim:</span>
                  <p className="mt-1 text-slate-200">&ldquo;I developed an AI-powered firewall.&rdquo;</p>
                </div>
                <div className="rounded-lg bg-navy-850 p-3 border border-brand-500/30">
                  <span className="text-xs font-semibold text-brand-400">AI Follow-Up 1:</span>
                  <p className="mt-1 text-slate-200">
                    &ldquo;Interesting. Can you explain how your firewall detects semantic prompt
                    attacks?&rdquo;
                  </p>
                </div>
                <div className="rounded-lg bg-navy-950 p-3 border border-slate-800">
                  <span className="text-xs font-semibold text-slate-400">Candidate Answer:</span>
                  <p className="mt-1 text-slate-200">&ldquo;It uses TF-IDF similarity.&rdquo;</p>
                </div>
                <div className="rounded-lg bg-navy-850 p-3 border border-brand-500/30">
                  <span className="text-xs font-semibold text-brand-400">AI Follow-Up 2:</span>
                  <p className="mt-1 text-slate-200">
                    &ldquo;Why did you choose TF-IDF instead of transformer-based sentence
                    embeddings? What are the limitations?&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. AI Interviewer Showcase */}
      <section id="interviewers" className="py-20 border-b border-slate-800/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
              AI-Generated Interviewer Roster
            </p>
            <h2 className="mt-2 text-3xl font-bold text-white">
              Select Role, Presentation, Voice &amp; Personality
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              All interviewers are explicitly AI-generated personas designed for corporate realism
              using authorized streaming avatar providers.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {AI_INTERVIEWERS.map((person) => (
              <div key={person.name} className="glass-card p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-brand-500/15 px-2.5 py-1 text-[11px] font-semibold text-brand-300">
                      AI-Generated
                    </span>
                    <span className="text-xs text-slate-400">{person.gender}</span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">{person.name}</h3>
                  <p className="text-sm font-medium text-brand-400">{person.role}</p>
                  <p className="mt-3 text-sm text-slate-300 leading-relaxed">{person.focus}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                  <span>{person.style}</span>
                  <span>{person.accent}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Performance Analytics Preview */}
      <section className="py-20 border-b border-slate-800/60 bg-navy-900/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 items-center">
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-brand-400" />
                  <span className="font-semibold text-white">Sample Rubric Scorecard</span>
                </div>
                <span className="font-mono text-xl font-bold text-emerald-400">85 / 100</span>
              </div>
              <div className="space-y-4">
                {[
                  { label: "Technical Knowledge", score: 85 },
                  { label: "Communication Clarity", score: 82 },
                  { label: "Project Understanding", score: 91 },
                  { label: "Problem Solving", score: 78 },
                  { label: "Answer Relevance", score: 88 },
                ].map((metric) => (
                  <div key={metric.label}>
                    <div className="flex justify-between text-xs font-medium text-slate-300 mb-1.5">
                      <span>{metric.label}</span>
                      <span className="font-mono">{metric.score}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-navy-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{ width: `${metric.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
                Transparent Evaluation Engine
              </p>
              <h2 className="mt-2 text-3xl font-bold text-white">
                Actionable Diagnostics, Not Opaque Scores
              </h2>
              <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                Every completed session delivers transparent scoring rubrics covering strengths,
                missing technical concepts, stronger answer structures, and recommended study
                topics—without claiming to infer honesty or personality from facial appearance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Testimonials (Clearly Identified Sample Content) */}
      <section className="py-20 border-b border-slate-800/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
                Sample Candidate Feedback
              </p>
              <h2 className="mt-2 text-3xl font-bold text-white">
                Designed for Serious Interview Preparation
              </h2>
            </div>
            <span className="text-xs text-slate-400 border border-slate-800 rounded-md px-2.5 py-1">
              Clearly identified sample demonstration content
            </span>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((item) => (
              <div key={item.name} className="glass-card p-6 flex flex-col justify-between">
                <p className="text-sm text-slate-300 leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                <div className="mt-6 pt-4 border-t border-slate-800">
                  <p className="text-sm font-semibold text-white">{item.name}</p>
                  <p className="text-xs text-slate-400">{item.context}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Pricing Section */}
      <section id="pricing" className="py-20 border-b border-slate-800/60 bg-navy-900/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-400">
              Free Launch Access
            </p>
            <h2 className="mt-2 text-3xl font-bold text-white">
              Currently 100% Free of Cost (Paid Plans Later)
            </h2>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                tier: "Community Free",
                price: "₹0",
                desc: "All features unlocked free during our open launch.",
                features: [
                  "Live photorealistic AI interviews",
                  "PDF/DOCX resume & JD matching",
                  "Live Coding Studio & AI Career Coach",
                  "Downloadable PDF evaluation reports",
                ],
                highlight: true,
              },
              {
                tier: "Pro (Future)",
                price: "Free Now",
                desc: "Future INR tier (₹999/mo later — included free today).",
                features: [
                  "Expanded monthly interview sessions",
                  "Advanced resume & JD gap matching",
                  "Technical & behavioral interview modes",
                  "Downloadable PDF evaluation scorecards",
                ],
                highlight: false,
              },
              {
                tier: "Premium (Future)",
                price: "Free Now",
                desc: "Future INR tier (₹2,499/mo later — included free today).",
                features: [
                  "Photorealistic WebRTC avatar sessions",
                  "Multi-agent panel interviews",
                  "Live coding studio & complexity review",
                  "Personal AI Career Coach & interview replay",
                ],
                highlight: false,
              },
            ].map((plan) => (
              <div
                key={plan.tier}
                className={`glass-card p-7 flex flex-col justify-between ${
                  plan.highlight ? "border-brand-500/70 ring-1 ring-brand-500/30" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white">{plan.tier}</h3>
                    {plan.highlight && (
                      <span className="rounded-full bg-brand-500/20 px-2.5 py-0.5 text-xs font-semibold text-brand-300">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-white">{plan.price}</p>
                  <p className="mt-2 text-sm text-slate-400">{plan.desc}</p>
                  <ul className="mt-6 space-y-3 text-sm text-slate-300">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-brand-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/register"
                  className={`mt-8 block w-full rounded-xl py-2.5 text-center text-sm font-semibold transition-colors ${
                    plan.highlight
                      ? "bg-brand-500 text-white hover:bg-brand-400"
                      : "border border-slate-700 bg-navy-900 text-slate-200 hover:bg-navy-800"
                  }`}
                >
                  Get Started with {plan.tier}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. FAQ */}
      <section id="faq" className="py-20 border-b border-slate-800/60">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-white text-center">
            Frequently Asked Questions
          </h2>
          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="glass-card overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-semibold text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-800 px-6 py-4 text-sm text-slate-300 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 13. Footer */}
      <footer className="bg-navy-950 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <Briefcase className="h-5 w-5 text-brand-400" />
            <span className="font-bold text-white">InterviewX AI</span>
            <span className="text-xs text-slate-500">
              • Face the Interview. Master the Experience. Get Hired.
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs text-slate-400">
            <Link to="/login" className="hover:text-white">
              Candidate Sign In
            </Link>
            <Link to="/register" className="hover:text-white">
              Create Account
            </Link>
            <span>AI-Generated Interviewers Disclosed</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
