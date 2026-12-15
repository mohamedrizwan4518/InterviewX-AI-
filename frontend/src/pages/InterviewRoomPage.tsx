import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Award,
  Captions,
  CheckCircle2,
  Code2,
  Download,
  FileText,
  Hand,
  History,
  Layers,
  Lightbulb,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Radio,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Wifi,
} from "lucide-react";
import { CodingStudioPanel } from "../components/CodingStudioPanel";
import {
  type AvatarSessionInfo,
  PhotorealisticAvatarStage,
} from "../components/PhotorealisticAvatarStage";
import { SystemDesignCanvas } from "../components/SystemDesignCanvas";
import { api, buildInterviewWsUrl, resolveMediaUrl } from "../services/api";
import { useAuthStore } from "../stores/authStore";
import { downloadReadinessCardPng } from "../utils/readinessCard";
import { OpenAIRealtimeWebRTCClient } from "../utils/realtimeWebrtc";
import { analyzeSpeechTurn } from "../utils/speechTelemetry";
import { speakAsInterviewer } from "../utils/speechVoice";
import type {
  ConversationalState,
  InterviewEvaluation,
  InterviewSession,
  TranscriptEntry,
} from "../types";

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const STATE_STYLES: Record<ConversationalState, { label: string; color: string }> = {
  idle: { label: "Idle", color: "bg-slate-700/60 text-slate-200" },
  speaking: { label: "Speaking", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
  listening: { label: "Listening", color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40" },
  thinking: { label: "Thinking...", color: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
  interrupted: { label: "Interrupted", color: "bg-orange-500/20 text-orange-300 border-orange-500/40" },
  reconnecting: { label: "Reconnecting", color: "bg-red-500/20 text-red-300 border-red-500/40" },
};

export function InterviewRoomPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.user);
  const userPhoto = resolveMediaUrl(authUser?.profile?.photo_url);

  // Room UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<"transcript" | "chat" | "history" | "notes">("transcript");
  const [captionsOn, setCaptionsOn] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [showCodingStudio, setShowCodingStudio] = useState(false);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [webrtcMediaStatus, setWebrtcMediaStatus] = useState("Local Media Standby");
  const [realtimeVoiceActive, setRealtimeVoiceActive] = useState(false);
  const [upgradedAnswers, setUpgradedAnswers] = useState<
    Array<{ question: string; candidate_answer: string; executive_rewrite: string; why_better: string }>
  >([]);
  const [upgradingAnswers, setUpgradingAnswers] = useState(false);
  const [activePanelRole, setActivePanelRole] = useState<string>("");
  const [mediaError, setMediaError] = useState("");
  const [notes, setNotes] = useState("");
  const [draftInput, setDraftInput] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [interimSpeech, setInterimSpeech] = useState("");
  const [pendingSpoken, setPendingSpoken] = useState("");

  // Live conversational & connection state
  const [convState, setConvState] = useState<ConversationalState>("idle");
  const [wsStatus, setWsStatus] = useState<"connecting" | "connected" | "reconnecting">("connecting");
  const [providerNotice, setProviderNotice] = useState<string>("");
  const [avatarInfo, setAvatarInfo] = useState<AvatarSessionInfo | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [latestCaption, setLatestCaption] = useState("");
  const [vadLevel, setVadLevel] = useState(0);
  const [evaluationReport, setEvaluationReport] = useState<InterviewEvaluation | null>(null);
  const [endingSession, setEndingSession] = useState(false);
  const [roundNumber, setRoundNumber] = useState(1);
  const [roundLabel, setRoundLabel] = useState("");
  const [hintLoading, setHintLoading] = useState(false);
  const [coachHint, setCoachHint] = useState<{
    framework?: string;
    key_angles?: string[];
    caution?: string;
    error?: string;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const roomPeerRef = useRef<RTCPeerConnection | null>(null);
  const realtimeRef = useRef<OpenAIRealtimeWebRTCClient | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const convStateRef = useRef<ConversationalState>("idle");
  const speakerOnRef = useRef(true);
  const micOnRef = useRef(false);
  const elapsedSecRef = useRef(0);
  const ignoreRecEndRef = useRef(false);
  const spokenBufferRef = useRef("");
  const silenceTimerRef = useRef<number | null>(null);
  const sessionMetaRef = useRef<{
    gender?: string;
    slug?: string;
    accent?: string;
    language?: string;
  }>({});

  useEffect(() => {
    convStateRef.current = convState;
  }, [convState]);

  useEffect(() => {
    speakerOnRef.current = speakerOn;
  }, [speakerOn]);

  useEffect(() => {
    micOnRef.current = micOn;
  }, [micOn]);

  useEffect(() => {
    elapsedSecRef.current = elapsedSec;
  }, [elapsedSec]);

  const { data: session, isLoading } = useQuery<InterviewSession>({
    queryKey: ["interview-session", sessionId],
    queryFn: async () => (await api.get(`/interviews/${sessionId}`)).data,
    enabled: Boolean(sessionId),
  });

  // Load initial transcripts & evaluation if completed
  useEffect(() => {
    if (!sessionId) return;
    api
      .get<TranscriptEntry[]>(`/interviews/${sessionId}/transcripts`)
      .then((res) => setTranscripts(res.data))
      .catch(() => {});

    api
      .post<AvatarSessionInfo>(`/interviews/${sessionId}/avatar-session`)
      .then((res) => setAvatarInfo(res.data))
      .catch(() => {});
  }, [sessionId]);

  useEffect(() => {
    if (session) {
      sessionMetaRef.current = {
        gender: session.interviewer?.gender_presentation,
        slug: session.interviewer?.slug,
        accent: session.interviewer?.accent,
        language: session.language,
      };
    }
    if (session?.interview_mode === "coding") {
      setShowCodingStudio(true);
    }
    if (session?.interview_mode === "system_design") {
      setShowWhiteboard(true);
    }
    if (session?.status === "completed" && sessionId) {
      api
        .get<InterviewEvaluation>(`/interviews/${sessionId}/evaluation`)
        .then((res) => setEvaluationReport(res.data))
        .catch(() => {});
    }
  }, [session, sessionId]);

  // Timer
  useEffect(() => {
    if (!session || session.status === "completed") return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [session]);

  const resumeRecognitionIfMicOn = useCallback(() => {
    if (!micOnRef.current || !recognitionRef.current) return;
    ignoreRecEndRef.current = false;
    window.setTimeout(() => {
      if (micOnRef.current && convStateRef.current !== "speaking") {
        try {
          recognitionRef.current?.start();
        } catch {
          // Already listening
        }
      }
    }, 250);
  }, []);

  const speakText = useCallback(
    (text: string) => {
      if (realtimeRef.current) {
        // OpenAI Realtime WebRTC streams native low-latency audio directly; avoid double TTS playback
        return;
      }
      if (!speakerOnRef.current || typeof window === "undefined" || !("speechSynthesis" in window)) {
        setConvState("listening");
        return;
      }
      if (recognitionRef.current && micOnRef.current) {
        ignoreRecEndRef.current = true;
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }
      speakAsInterviewer(text, {
        ...sessionMetaRef.current,
        onEnd: () => {
          setConvState("listening");
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: "state_change", state: "listening" }));
          }
          resumeRecognitionIfMicOn();
        },
      });
    },
    [resumeRecognitionIfMicOn]
  );

  const handleInterrupt = useCallback(() => {
    realtimeRef.current?.interrupt();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "interrupt" }));
    }
    setConvState("listening");
    resumeRecognitionIfMicOn();
  }, [resumeRecognitionIfMicOn]);

  const submitCandidateAnswer = useCallback(
    async (rawText: string, wasInterrupted = false) => {
      const text = rawText.trim();
      if (!text || !sessionId) return;

      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      spokenBufferRef.current = "";
      setPendingSpoken("");
      setInterimSpeech("");

      if (convStateRef.current === "speaking") {
        handleInterrupt();
      }

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "candidate_utterance",
            text,
            timestamp_ms: elapsedSecRef.current * 1000,
            was_interrupted: wasInterrupted,
          })
        );
        return;
      }

      setConvState("thinking");
      try {
        const { data } = await api.post<{ reply?: string; error?: string }>(
          `/interviews/${sessionId}/message`,
          { text, was_interrupted: wasInterrupted }
        );
        const trRes = await api.get<TranscriptEntry[]>(`/interviews/${sessionId}/transcripts`);
        setTranscripts(trRes.data);
        if (data.reply) {
          setLatestCaption(data.reply);
          setConvState("speaking");
          speakText(data.reply);
        } else {
          if (data.error) setProviderNotice(data.error);
          setConvState("listening");
        }
      } catch {
        setMediaError("Could not send your response to the server. Please check connection.");
        setConvState("listening");
      }
    },
    [handleInterrupt, sessionId, speakText]
  );

  // WebSocket Connection with reconnect handling
  useEffect(() => {
    if (!sessionId || session?.status === "completed") return;

    let active = true;
    let reconnectTimer: number | undefined;

    const connect = () => {
      if (!active) return;
      const ws = new WebSocket(buildInterviewWsUrl(sessionId));
      wsRef.current = ws;

      ws.onopen = () => {
        setWsStatus("connected");
      };

      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.type === "connected") {
          setConvState(msg.state ?? "idle");
          ws.send(JSON.stringify({ type: "start_interview" }));
        } else if (msg.type === "state") {
          setConvState(msg.state);
        } else if (msg.type === "interrupted_ack") {
          setConvState("listening");
        } else if (msg.type === "transcript") {
          setTranscripts((prev) =>
            prev.some((e) => e.id === msg.entry.id) ? prev : [...prev, msg.entry]
          );
        } else if (msg.type === "ai_response") {
          setTranscripts((prev) =>
            prev.some((e) => e.id === msg.entry.id) ? prev : [...prev, msg.entry]
          );
          setLatestCaption(msg.text);
          if (msg.agent_role) setActivePanelRole(msg.agent_role);
          setProviderNotice("");
          speakText(msg.text);
        } else if (msg.type === "provider_unconfigured") {
          setProviderNotice(msg.message);
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setWsStatus("reconnecting");
        setConvState("reconnecting");
        reconnectTimer = window.setTimeout(connect, 2500);
      };
    };

    connect();

    return () => {
      active = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, [sessionId, session?.status, speakText]);

  const publishRoomMedia = useCallback(async (stream: MediaStream) => {
    try {
      roomPeerRef.current?.close();
      const pc = new RTCPeerConnection();
      roomPeerRef.current = pc;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: "webrtc_offer",
            sdp_len: offer.sdp?.length ?? 0,
            video_published: stream.getVideoTracks().some((t) => t.readyState === "live"),
            audio_published: stream.getAudioTracks().some((t) => t.readyState === "live"),
            ice_state: pc.iceConnectionState,
          })
        );
      }
      setWebrtcMediaStatus("WebRTC Media Published");
    } catch {
      // Non-blocking fallback
    }
  }, []);

  // Camera Toggle
  const toggleCamera = async () => {
    setMediaError("");
    if (camOn) {
      localStreamRef.current?.getVideoTracks().forEach((t) => t.stop());
      setCamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: micOn });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setCamOn(true);
      await publishRoomMedia(stream);
      if (session?.recording_consent && typeof MediaRecorder !== "undefined" && !mediaRecorderRef.current) {
        try {
          const rec = new MediaRecorder(stream, { mimeType: "video/webm" });
          rec.ondataavailable = (ev) => {
            if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
          };
          rec.start(1000);
          mediaRecorderRef.current = rec;
        } catch {
          // Ignore unsupported codec fallback
        }
      }
    } catch {
      setMediaError("Camera permission denied or no camera device detected.");
    }
  };

  // Microphone + VAD Barge-in + Continuous Auto-Submit SpeechRecognition Toggle
  const toggleMic = async () => {
    setMediaError("");
    if (micOn) {
      micOnRef.current = false;
      ignoreRecEndRef.current = true;
      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (spokenBufferRef.current.trim()) {
        submitCandidateAnswer(spokenBufferRef.current.trim());
      }
      localStreamRef.current?.getAudioTracks().forEach((t) => t.stop());
      realtimeRef.current?.disconnect();
      realtimeRef.current = null;
      setRealtimeVoiceActive(false);
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
      setMicOn(false);
      setVadLevel(0);
      setInterimSpeech("");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: camOn });
      localStreamRef.current = stream;
      micOnRef.current = true;
      setMicOn(true);
      await publishRoomMedia(stream);

      // Connect OpenAI Realtime WebRTC full-duplex audio if backend OPENAI_API_KEY is configured
      if (sessionId && !realtimeRef.current) {
        const rtClient = new OpenAIRealtimeWebRTCClient({
          onStateChange: (st) => {
            if (st === "speaking" || st === "listening") setConvState(st);
          },
          onCandidateTranscript: (text) => {
            if (text) submitCandidateAnswer(text, false);
          },
          onAiTranscriptDelta: (partial) => setLatestCaption(partial),
          onAiTranscriptDone: (finalReply) => {
            setLatestCaption(finalReply);
          },
        });
        rtClient.connect(sessionId, stream).then((res) => {
          if (res.connected) {
            realtimeRef.current = rtClient;
            setRealtimeVoiceActive(true);
          } else {
            rtClient.disconnect();
            setRealtimeVoiceActive(false);
          }
        });
      }

      // Web Audio VAD level monitor for automatic barge-in interruption
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const tickVad = () => {
        if (!stream.getAudioTracks().some((t) => t.readyState === "live")) {
          audioCtx.close().catch(() => {});
          return;
        }
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setVadLevel(Math.min(100, Math.round(avg * 1.6)));
        if (avg > 28 && convStateRef.current === "speaking") {
          handleInterrupt();
        }
        requestAnimationFrame(tickVad);
      };
      requestAnimationFrame(tickVad);

      // Continuous browser Web Speech API dictation with live interim UI + 1.5s pause auto-send
      const SpeechRec =
        (
          window as unknown as {
            SpeechRecognition?: new () => SpeechRecognitionInstance & { resultIndex?: number };
            webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
          }
        ).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
          .webkitSpeechRecognition;

      if (!SpeechRec) {
        setMediaError(
          "Live voice-to-text requires Google Chrome or Microsoft Edge. You can still type answers on the right."
        );
        return;
      }

      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang =
        session?.language === "Tamil"
          ? "ta-IN"
          : session?.language === "Hindi"
          ? "hi-IN"
          : "en-US";

      rec.onresult = (event: {
        resultIndex?: number;
        results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
      }) => {
        let interim = "";
        let newlyFinal = "";
        const startIdx = event.resultIndex ?? 0;
        for (let i = startIdx; i < event.results.length; i++) {
          const res = event.results[i];
          const chunk = res[0]?.transcript ?? "";
          if (res.isFinal) {
            newlyFinal += chunk + " ";
          } else {
            interim += chunk;
          }
        }
        setInterimSpeech(interim.trim());

        if (newlyFinal.trim()) {
          const nextBuf = `${spokenBufferRef.current} ${newlyFinal.trim()}`.trim();
          spokenBufferRef.current = nextBuf;
          setPendingSpoken(nextBuf);
        }

        if (newlyFinal.trim() || interim.trim()) {
          if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
          silenceTimerRef.current = window.setTimeout(() => {
            const ready = spokenBufferRef.current.trim();
            if (ready) {
              submitCandidateAnswer(ready);
            }
          }, 1500);
        }
      };

      rec.onerror = (ev) => {
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          setMediaError("Microphone speech recognition blocked by browser permissions.");
          micOnRef.current = false;
          setMicOn(false);
        }
      };

      rec.onend = () => {
        if (ignoreRecEndRef.current) {
          ignoreRecEndRef.current = false;
          return;
        }
        if (micOnRef.current && convStateRef.current !== "speaking") {
          window.setTimeout(() => {
            if (micOnRef.current && convStateRef.current !== "speaking") {
              try {
                rec.start();
              } catch {
                // Ignore if already started
              }
            }
          }, 250);
        }
      };

      ignoreRecEndRef.current = false;
      rec.start();
      recognitionRef.current = rec;
    } catch {
      setMediaError("Microphone permission denied or unavailable.");
    }
  };

  // Screen Share Toggle
  const toggleScreenShare = async () => {
    setMediaError("");
    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      setScreenSharing(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = stream;
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
      }
      stream.getVideoTracks()[0].onended = () => setScreenSharing(false);
      setScreenSharing(true);
    } catch {
      setMediaError("Screen sharing cancelled or blocked by browser.");
    }
  };

  const sendTextMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draftInput.trim();
    if (!text) return;
    submitCandidateAnswer(text, convState === "speaking");
    setDraftInput("");
  };

  const handleNextRound = async () => {
    if (!sessionId) return;
    const { data } = await api.post(`/interviews/${sessionId}/next-round`);
    setRoundNumber(data.round_number);
    setRoundLabel(data.title);
    setActivePanelRole(data.agent_role);
  };

  const handleEndInterview = async () => {
    if (!sessionId) return;
    setEndingSession(true);
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        await new Promise<void>((resolve) => {
          mediaRecorderRef.current!.onstop = () => resolve();
          mediaRecorderRef.current!.stop();
        });
      }
      if (session?.recording_consent && recordedChunksRef.current.length > 0) {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const form = new FormData();
        form.append("file", blob, `interview-${sessionId}.webm`);
        await api
          .post(`/interviews/${sessionId}/recording`, form, {
            headers: { "Content-Type": "multipart/form-data" },
          })
          .catch(() => {});
      }
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      roomPeerRef.current?.close();
      realtimeRef.current?.disconnect();
      recognitionRef.current?.stop();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      const { data } = await api.post(`/interviews/${sessionId}/end`);
      if (data.evaluation_status?.evaluation) {
        const evRes = await api.get<InterviewEvaluation>(`/interviews/${sessionId}/evaluation`);
        setEvaluationReport(evRes.data);
      } else if (data.evaluation_status?.error) {
        setProviderNotice(data.evaluation_status.error);
        navigate("/dashboard");
      } else {
        navigate("/dashboard");
      }
    } finally {
      setEndingSession(false);
    }
  };

  const handleUpgradeAnswers = async () => {
    if (!sessionId) return;
    setUpgradingAnswers(true);
    try {
      const { data } = await api.post(`/interviews/${sessionId}/upgrade-answers`);
      setUpgradedAnswers(data.rewrites ?? []);
    } finally {
      setUpgradingAnswers(false);
    }
  };

  const downloadPdfReport = async () => {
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

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  if (isLoading || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-slate-300">
        Loading interview room...
      </div>
    );
  }

  // Post-Interview Evaluation Screen
  if (evaluationReport) {
    return (
      <div className="min-h-screen bg-canvas text-[#FAF8F5] p-6">
        <div className="mx-auto max-w-4xl studio-surface-accent rounded-2xl p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest accent-text">
                AI Performance Assessment
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#FAF8F5]">{session.title}</h1>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400">Overall Score</span>
              <p className="font-mono text-3xl font-extrabold text-emerald-400">
                {evaluationReport.overall_score}/100
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{evaluationReport.summary}</p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Technical Knowledge", evaluationReport.technical_score],
              ["Communication", evaluationReport.communication_score],
              ["Answer Relevance", evaluationReport.relevance_score],
              ["Problem Solving", evaluationReport.problem_solving_score],
              ["Project Understanding", evaluationReport.project_understanding_score],
            ].map(([label, score]) => (
              <div key={String(label)} className="rounded-xl border border-white/[0.08] bg-inset p-4">
                <span className="text-xs text-slate-400">{label}</span>
                <p className="mt-1 font-mono text-xl font-bold text-[#FAF8F5]">{score}/100</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-white/[0.08] bg-inset p-4">
              <h3 className="text-sm font-semibold text-emerald-400 mb-2">Strengths</h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {evaluationReport.strengths.map((s) => (
                  <li key={s} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-inset p-4">
              <h3 className="text-sm font-semibold text-amber-400 mb-2">
                Weaknesses &amp; Missing Concepts
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {[...evaluationReport.weaknesses, ...evaluationReport.missing_concepts].map((w) => (
                  <li key={w}>• {w}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap justify-between items-center gap-3 pt-4 border-t border-white/[0.08]">
            <button
              onClick={handleUpgradeAnswers}
              disabled={upgradingAnswers}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {upgradingAnswers ? "Rewriting Answers..." : "AI Staff Answer Rewriter"}
            </button>

            <div className="flex flex-wrap justify-end gap-3">
              <button
                onClick={() => navigate(`/replay/${sessionId}`)}
                className="rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-amber-400/40"
              >
                Open Full Replay
              </button>
              <button
                onClick={() =>
                  downloadReadinessCardPng({
                    candidateName: authUser?.full_name || "Candidate",
                    sessionTitle: session.title,
                    mode: session.interview_mode,
                    overallScore: evaluationReport.overall_score,
                    technicalScore: evaluationReport.technical_score,
                    communicationScore: evaluationReport.communication_score,
                    relevanceScore: evaluationReport.relevance_score,
                    problemSolvingScore: evaluationReport.problem_solving_score,
                    projectScore: evaluationReport.project_understanding_score,
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl border border-purple-400/40 bg-purple-500/15 px-4 py-2.5 text-sm font-semibold text-purple-200 hover:bg-purple-500/25"
              >
                <Award className="h-4 w-4" />
                Share Card (PNG)
              </button>
              <button
                onClick={downloadPdfReport}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-inset px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-amber-400/40"
              >
                <Download className="h-4 w-4 accent-text" />
                Download PDF Report
              </button>
              <button
                onClick={() => navigate("/dashboard")}
                className="btn-executive rounded-xl px-5 py-2.5 text-sm"
              >
                Return to Candidate Dashboard
              </button>
            </div>
          </div>

          {upgradedAnswers.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-white/[0.08]">
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-sky-400" />
                Your Answers vs Staff-Level Executive Rewrites
              </h3>
              <div className="space-y-3">
                {upgradedAnswers.map((item, i) => (
                  <div key={i} className="rounded-xl border border-white/[0.1] bg-inset p-4 space-y-2.5 text-xs">
                    <p className="font-semibold text-sky-300">Q: {item.question}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-lg border border-white/[0.08] bg-canvas p-3">
                        <span className="font-mono text-[10px] text-slate-400 uppercase block mb-1">
                          Your Original Answer
                        </span>
                        <p className="text-slate-300 leading-relaxed">{item.candidate_answer}</p>
                      </div>
                      <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-3">
                        <span className="font-mono text-[10px] text-emerald-300 uppercase block mb-1">
                          Staff-Level Upgrade
                        </span>
                        <p className="text-white leading-relaxed">{item.executive_rewrite}</p>
                      </div>
                    </div>
                    <p className="text-[11px] text-amber-300 font-mono">Why stronger: {item.why_better}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const aiQuestions = transcripts.filter((t) => t.speaker_type === "ai_interviewer");

  return (
    <div className="flex h-screen flex-col bg-canvas text-[#FAF8F5] overflow-hidden">
      {/* TOP BAR */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-inset px-4 py-2.5 text-xs">
        <div className="flex items-center gap-3">
          <div className="accent-pill flex h-7 w-7 items-center justify-center rounded-md">
            <Video className="h-4 w-4" />
          </div>
          <div>
            <h1 className="font-semibold text-[#FAF8F5] text-sm">{session.title}</h1>
            <p className="text-[11px] text-slate-400 capitalize">
              {roundLabel || `Round ${roundNumber} • ${session.interview_mode.replace("_", " ")}`} •{" "}
              {session.difficulty} • {session.language}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleNextRound}
            className="rounded-lg border border-white/[0.12] bg-black/30 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-amber-400/40"
          >
            Next Round →
          </button>
          {session.recording_consent && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 border border-red-500/30 px-2.5 py-1 text-[11px] font-semibold text-red-300">
              <Radio className="h-3 w-3 animate-pulse" />
              REC (Consent Active)
            </span>
          )}
          <span className="font-mono text-slate-200 bg-black/35 border border-white/[0.08] rounded-lg px-2.5 py-1">
            {formatTimer(elapsedSec)} / {session.duration_minutes}:00
          </span>
          <span className="font-mono text-[10px] rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-sky-200 hidden md:inline">
            {realtimeVoiceActive ? "OpenAI Realtime WebRTC" : webrtcMediaStatus}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium ${
              wsStatus === "connected"
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-amber-500/15 text-amber-300"
            }`}
          >
            <Wifi className="h-3.5 w-3.5" />
            {wsStatus === "connected" ? "Connected" : "Reconnecting..."}
          </span>
        </div>
      </header>

      {/* MAIN AREA + SIDEBAR */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* MAIN VIDEO STAGE */}
        <div className="relative flex-1 flex flex-col p-4 gap-4 overflow-hidden">
          {mediaError && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{mediaError}</span>
            </div>
          )}

          {providerNotice && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{providerNotice}</span>
            </div>
          )}

          {/* Main Video Stage + Optional Split Coding Studio */}
          <div className={`flex-1 min-h-0 grid gap-4 ${showCodingStudio ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-1"}`}>
            {/* Photorealistic AI Interviewer Container */}
            <div className="relative flex-1 min-h-[280px] rounded-2xl border border-white/[0.08] bg-inset overflow-hidden flex flex-col justify-between">
            {/* Top Overlay Badges */}
            <div className="z-10 flex items-center justify-between p-4">
              <div className="flex items-center gap-2">
                <span className="accent-pill inline-flex items-center gap-1.5 rounded-lg backdrop-blur px-3 py-1.5 text-xs font-semibold">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI-Generated Interviewer • {session.interviewer?.name ?? "Corporate AI"}
                </span>
                {session.is_panel_mode && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-black/75 border border-white/[0.12] px-2.5 py-1.5 text-xs text-slate-200">
                    <Users className="h-3.5 w-3.5 accent-text" />
                    Panel Mode Active
                  </span>
                )}
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${STATE_STYLES[convState].color}`}
              >
                <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
                {STATE_STYLES[convState].label}
              </span>
            </div>

            {/* Direct WebRTC SDK Stream (Tavus Daily / LiveAvatar / Simli) OR Honest Provider Card */}
            <PhotorealisticAvatarStage
              avatarInfo={avatarInfo}
              interviewer={session.interviewer}
              micOn={micOn}
              camOn={camOn}
              speakerOn={speakerOn}
              onWebRtcStatusChange={setWebrtcMediaStatus}
            />

            {(session.interview_mode === "group_discussion" || session.is_panel_mode) && !avatarInfo?.configured && (
              <div className="z-10 mx-auto max-w-xl px-6 pb-2">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left">
                  {(session.interview_mode === "group_discussion"
                    ? ["Data & Feasibility Peer", "Product & Strategy Peer", "Architecture & Risk Peer", "Candidate (You)"]
                    : ["HR Manager", "Technical Lead", "Senior Engineer", "Hiring Manager"]
                  ).map((panelRole) => {
                    const isSpeaking = activePanelRole === panelRole;
                    return (
                      <div
                        key={panelRole}
                        className={`rounded-lg border p-2.5 text-[11px] ${
                          isSpeaking
                            ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-200"
                            : "border-white/[0.08] bg-canvas/80 text-slate-300"
                        }`}
                      >
                        <span className="font-semibold accent-text block">
                          {panelRole.includes("You") ? panelRole : `${panelRole} (AI)`}
                        </span>
                        <span>
                          {panelRole.includes("You")
                            ? "Active Participant"
                            : isSpeaking
                            ? "Speaking Turn"
                            : "Context Synced"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Captions Overlay & Candidate PiP */}
            <div className="z-10 flex items-end justify-between p-4 gap-4">
              {captionsOn && latestCaption ? (
                <div className="max-w-2xl rounded-xl bg-black/75 backdrop-blur px-4 py-2.5 text-xs sm:text-sm text-[#FAF8F5] border border-white/[0.12]">
                  <span className="font-semibold accent-text mr-2">Live Captions:</span>
                  {latestCaption}
                </div>
              ) : (
                <div />
              )}

              {/* Candidate Webcam / Screen Share PiP */}
              <div className="flex items-end gap-3">
                {screenSharing && (
                  <div className="h-28 w-44 overflow-hidden rounded-xl border border-amber-400/50 bg-black shadow-lg">
                    <video ref={screenVideoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
                  </div>
                )}
                <div className="relative h-28 w-44 overflow-hidden rounded-xl border border-white/[0.12] bg-inset shadow-xl flex items-center justify-center">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className={`h-full w-full object-cover ${camOn ? "block" : "hidden"}`}
                  />
                  {!camOn &&
                    (userPhoto ? (
                      <img
                        src={userPhoto}
                        alt="Candidate"
                        className="h-full w-full object-cover opacity-85"
                      />
                    ) : (
                      <div className="text-center text-[11px] text-slate-400">
                        <VideoOff className="h-5 w-5 mx-auto mb-1 text-slate-500" />
                        Camera Off
                      </div>
                    ))}
                  <span className="absolute bottom-1.5 left-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-slate-200">
                    You {micOn ? `• Mic ${vadLevel}%` : "• Muted"}
                  </span>
                </div>
              </div>
            </div>
            </div>
            {showCodingStudio && (
              <div className="min-h-[320px] h-full">
                <CodingStudioPanel sessionId={sessionId} />
              </div>
            )}
            {showWhiteboard && (
              <div className="min-h-[360px] h-full overflow-y-auto rounded-2xl border border-white/[0.1] bg-canvas p-4">
                <SystemDesignCanvas compact />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        {sidebarOpen && (
          <aside className="w-full max-w-sm border-l border-white/[0.08] bg-inset/95 flex flex-col">
            <div className="grid grid-cols-4 border-b border-white/[0.08] text-[11px] font-medium">
              {[
                ["transcript", "Transcript", MessageSquare],
                ["chat", "Answer", Send],
                ["history", "Questions", History],
                ["notes", "Notes", FileText],
              ].map(([id, label, Icon]) => {
                const TabIcon = Icon as typeof MessageSquare;
                const active = activeTab === id;
                return (
                  <button
                    key={String(id)}
                    onClick={() => setActiveTab(id as typeof activeTab)}
                    className={`flex items-center justify-center gap-1 py-3 border-b-2 transition-colors ${
                      active
                        ? "border-amber-400 text-[#FAF8F5] bg-black/25"
                        : "border-transparent text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <TabIcon className="h-3.5 w-3.5" />
                    <span>{String(label)}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(activeTab === "transcript" || activeTab === "chat") && (
                <>
                  {transcripts.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Waiting for conversation turns. Type below or enable your microphone to
                      speak.
                    </p>
                  ) : (
                    transcripts.map((entry) => (
                      <div
                        key={entry.id}
                        className={`rounded-xl p-3 text-xs border ${
                          entry.speaker_type === "ai_interviewer"
                            ? "bg-canvas/80 border-white/[0.08]"
                            : "bg-black/25 border-white/[0.12]"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className={`font-semibold ${
                              entry.speaker_type === "ai_interviewer"
                                ? "accent-text"
                                : "text-emerald-300"
                            }`}
                          >
                            {entry.speaker_name}
                          </span>
                          {entry.was_interrupted && (
                            <span className="text-[10px] text-orange-300">Barge-in</span>
                          )}
                        </div>
                        <p className="text-slate-200 leading-relaxed">{entry.text}</p>
                      </div>
                    ))
                  )}
                </>
              )}

              {activeTab === "history" && (
                <div className="space-y-2.5">
                  {aiQuestions.length === 0 ? (
                    <p className="text-xs text-slate-400">No questions logged yet.</p>
                  ) : (
                    aiQuestions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="rounded-xl border border-white/[0.08] bg-canvas/80 p-3 text-xs"
                      >
                        <span className="font-mono text-[10px] accent-text">Q{idx + 1}</span>
                        <p className="mt-1 text-slate-200">{q.text}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === "notes" && (
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Jot down architecture notes, edge cases, or STAR bullet points..."
                  className="h-full w-full resize-none rounded-xl border border-white/[0.12] bg-canvas p-3 text-xs text-slate-200 focus:border-amber-400/50 focus:outline-none"
                />
              )}
            </div>

            {/* Live Answer Craft HUD & Coach Whisper Hint */}
            <div className="border-t border-white/[0.08] px-3 py-2.5 space-y-2 bg-black/20">
              {(() => {
                const combined = `${draftInput} ${notes}`.toLowerCase();
                const words = draftInput.trim() ? draftInput.trim().split(/\s+/).length : 0;
                const estSec = Math.max(0, Math.round((words / 135) * 60));
                const starChecks = [
                  { k: "S", label: "Situation", hit: /\b(team|project|when|context|system|at)\b/.test(combined) },
                  { k: "T", label: "Task", hit: /\b(goal|task|needed|responsible|target|sla)\b/.test(combined) },
                  { k: "A", label: "Action", hit: /\b(built|designed|implemented|optimized|migrated|led|used)\b/.test(combined) },
                  { k: "R", label: "Result", hit: /\b(%|ms|latency|reduced|improved|saved|users|uptime)\b/.test(combined) },
                ];
                return (
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-slate-400">{words}w • ~{estSec}s</span>
                      <div className="flex items-center gap-1">
                        {starChecks.map((s) => (
                          <span
                            key={s.k}
                            title={`${s.label} signal`}
                            className={`rounded px-1.5 py-0.5 font-mono font-bold ${
                              s.hit
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                : "bg-white/[0.04] text-slate-500 border border-white/[0.06]"
                            }`}
                          >
                            {s.k}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={hintLoading}
                      onClick={async () => {
                        if (!sessionId) return;
                        setHintLoading(true);
                        try {
                          const { data } = await api.post(`/interviews/${sessionId}/coach-hint`, {
                            draft_text: `${draftInput} ${notes}`.trim(),
                          });
                          setCoachHint(data);
                        } catch {
                          setCoachHint({ error: "Could not fetch hint." });
                        } finally {
                          setHintLoading(false);
                        }
                      }}
                      className="accent-pill inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold hover:brightness-110 disabled:opacity-50"
                    >
                      <Lightbulb className="h-3 w-3" />
                      {hintLoading ? "Thinking..." : "Coach Hint"}
                    </button>
                  </div>
                );
              })()}

              {coachHint && (
                <div className="rounded-xl border border-amber-400/25 bg-canvas p-2.5 text-[11px] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold accent-text">
                      Whisper Coach {coachHint.framework ? `• ${coachHint.framework}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCoachHint(null)}
                      className="text-slate-400 hover:text-white text-[10px]"
                    >
                      Dismiss
                    </button>
                  </div>
                  {coachHint.error ? (
                    <p className="text-red-300">{coachHint.error}</p>
                  ) : (
                    <>
                      <ul className="space-y-0.5 text-slate-200">
                        {(coachHint.key_angles ?? []).map((a) => (
                          <li key={a}>• {a}</li>
                        ))}
                      </ul>
                      {coachHint.caution && (
                        <p className="text-amber-300/90 pt-0.5">Avoid: {coachHint.caution}</p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {(() => {
              const allSpoken = [
                ...transcripts.filter((t) => t.speaker_type === "candidate").map((t) => t.text),
                pendingSpoken,
                interimSpeech,
              ]
                .filter(Boolean)
                .join(" ");
              if (!allSpoken.trim()) return null;
              const tele = analyzeSpeechTurn(allSpoken, Math.max(elapsedSec, 20));
              return (
                <div className="mx-3 mb-2 rounded-xl border border-sky-400/25 bg-sky-500/10 px-3 py-2 text-[10px] space-y-1.5">
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-sky-300 font-semibold">SPEECH CLARITY HUD</span>
                    <span
                      className={
                        tele.paceStatus === "optimal"
                          ? "text-emerald-300"
                          : tele.paceStatus === "fast"
                          ? "text-amber-300"
                          : "text-slate-300"
                      }
                    >
                      {tele.wpm} WPM ({tele.paceStatus.replace("_", " ")})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 font-mono">
                    <span
                      className={`rounded px-1.5 py-0.5 ${
                        tele.fillerCount === 0
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-200"
                      }`}
                    >
                      Fillers: {tele.fillerCount}
                    </span>
                    {[
                      ["S", tele.starSignals.situation],
                      ["T", tele.starSignals.task],
                      ["A", tele.starSignals.action],
                      ["R", tele.starSignals.result],
                      ["Metrics", tele.starSignals.hasMetrics],
                    ].map(([lbl, hit]) => (
                      <span
                        key={String(lbl)}
                        className={`rounded px-1.5 py-0.5 border ${
                          hit
                            ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                            : "border-white/10 bg-black/25 text-slate-400"
                        }`}
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {(micOn || pendingSpoken || interimSpeech) && (
              <div className="mx-3 mb-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-semibold text-emerald-300 mr-1.5">
                    {pendingSpoken || interimSpeech ? "Hearing you:" : "Mic Listening — Speak naturally (auto-sends on 1.5s pause)"}
                  </span>
                  <span className="text-[#FAF8F5] break-words">
                    {[pendingSpoken, interimSpeech].filter(Boolean).join(" ")}
                  </span>
                </div>
                {pendingSpoken && (
                  <button
                    type="button"
                    onClick={() => submitCandidateAnswer(pendingSpoken)}
                    className="btn-executive shrink-0 rounded-lg px-2.5 py-1 text-[10px]"
                  >
                    Send Now
                  </button>
                )}
              </div>
            )}

            {/* Candidate Message / Spoken Answer Fallback Input */}
            <form onSubmit={sendTextMessage} className="border-t border-white/[0.08] p-3 flex gap-2">
              <input
                value={draftInput}
                onChange={(e) => setDraftInput(e.target.value)}
                placeholder="Type an answer or follow-up..."
                className="flex-1 rounded-xl border border-white/[0.12] bg-canvas px-3 py-2 text-xs text-[#FAF8F5] placeholder-slate-500 focus:border-amber-400/50 focus:outline-none"
              />
              <button
                type="submit"
                className="btn-executive rounded-xl px-3 py-2"
                title="Send Response"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </aside>
        )}
      </div>

      {/* BOTTOM CONTROL BAR */}
      <footer className="flex flex-wrap items-center justify-center gap-3 border-t border-white/[0.08] bg-inset px-4 py-3">
        <button
          onClick={toggleMic}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-colors ${
            micOn ? "bg-black/40 text-[#FAF8F5] border border-amber-400/50" : "bg-red-500/20 text-red-300 border border-red-500/30"
          }`}
        >
          {micOn ? <Mic className="h-4 w-4 text-emerald-400" /> : <MicOff className="h-4 w-4" />}
          {micOn ? "Mic On" : "Mic Off"}
        </button>

        <button
          onClick={toggleCamera}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-colors ${
            camOn ? "bg-black/40 text-[#FAF8F5] border border-white/[0.15]" : "bg-canvas text-slate-300 border border-white/[0.08]"
          }`}
        >
          {camOn ? <Video className="h-4 w-4 text-emerald-400" /> : <VideoOff className="h-4 w-4" />}
          {camOn ? "Camera On" : "Camera Off"}
        </button>

        <button
          onClick={() => setSpeakerOn((s) => !s)}
          className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-canvas px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-amber-400/30"
        >
          {speakerOn ? <Volume2 className="h-4 w-4 accent-text" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
          Speaker
        </button>

        <button
          onClick={toggleScreenShare}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium ${
            screenSharing
              ? "accent-pill"
              : "border-white/[0.08] bg-canvas text-slate-200 hover:border-amber-400/30"
          }`}
        >
          <MonitorUp className="h-4 w-4" />
          {screenSharing ? "Stop Share" : "Share Screen"}
        </button>

        <button
          onClick={() => setCaptionsOn((c) => !c)}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium ${
            captionsOn
              ? "border-amber-400/40 bg-black/40 text-[#FAF8F5]"
              : "border-white/[0.08] bg-canvas text-slate-400"
          }`}
        >
          <Captions className="h-4 w-4" />
          Captions
        </button>

        <button
          onClick={() => setShowCodingStudio((s) => !s)}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium ${
            showCodingStudio
              ? "accent-pill"
              : "border-white/[0.08] bg-canvas text-slate-200 hover:border-amber-400/30"
          }`}
        >
          <Code2 className="h-4 w-4" />
          Coding Studio
        </button>

        <button
          onClick={() => setShowWhiteboard((s) => !s)}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium ${
            showWhiteboard
              ? "accent-pill"
              : "border-white/[0.08] bg-canvas text-slate-200 hover:border-sky-400/40"
          }`}
        >
          <Layers className="h-4 w-4 text-sky-400" />
          Whiteboard
        </button>

        <button
          onClick={handleInterrupt}
          className="inline-flex items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/15 px-4 py-2.5 text-xs font-semibold text-orange-300 hover:bg-orange-500/25"
          title="Barge-in / Interrupt AI Interviewer"
        >
          <Hand className="h-4 w-4" />
          Interrupt
        </button>

        <button
          onClick={() => setSidebarOpen((o) => !o)}
          className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-canvas px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-amber-400/30"
        >
          <MessageSquare className="h-4 w-4" />
          Chat &amp; Transcript
        </button>

        <button
          onClick={handleEndInterview}
          disabled={endingSession}
          className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-60"
        >
          <PhoneOff className="h-4 w-4" />
          {endingSession ? "Evaluating..." : "End Interview"}
        </button>
      </footer>
    </div>
  );
}
