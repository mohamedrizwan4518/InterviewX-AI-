import { useEffect, useRef, useState } from "react";
import DailyIframe, { type DailyCall } from "@daily-co/daily-js";
import { LiveAvatarSession, SessionEvent } from "@heygen/liveavatar-web-sdk";
import { LogLevel, SimliClient } from "simli-client";
import { Radio, Video } from "lucide-react";
import type { Interviewer } from "../types";

export interface AvatarSessionInfo {
  configured: boolean;
  provider: string;
  mode: string;
  session_id?: string;
  stream_url?: string;
  session_token?: string;
  message: string;
  required_env_vars: string[];
}

interface Props {
  avatarInfo: AvatarSessionInfo | null;
  interviewer?: Interviewer | null;
  micOn: boolean;
  camOn: boolean;
  speakerOn: boolean;
  onWebRtcStatusChange?: (status: string) => void;
}

export function PhotorealisticAvatarStage({
  avatarInfo,
  interviewer,
  micOn,
  camOn,
  speakerOn,
  onWebRtcStatusChange,
}: Props) {
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const dailyRef = useRef<DailyCall | null>(null);
  const liveAvatarRef = useRef<LiveAvatarSession | null>(null);
  const simliRef = useRef<SimliClient | null>(null);

  const [sdkConnected, setSdkConnected] = useState(false);
  const [useIframeFallback, setUseIframeFallback] = useState(false);
  const [sdkError, setSdkError] = useState("");

  // Connect official WebRTC SDK based on active backend provider (Tavus Daily / LiveAvatar / Simli)
  useEffect(() => {
    if (!avatarInfo?.configured) return;
    let cancelled = false;
    setSdkError("");
    setSdkConnected(false);

    // 1. Tavus CVI via Daily WebRTC CallObject (native track binding + candidate media publishing)
    if (avatarInfo.provider === "tavus" && avatarInfo.stream_url && !useIframeFallback) {
      try {
        const call = DailyIframe.createCallObject();
        dailyRef.current = call;

        const handleTrack = (ev: { participant?: { local?: boolean } | null; track?: MediaStreamTrack }) => {
          if (!ev?.track || ev.participant?.local) return;
          if (ev.track.kind === "video" && remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = new MediaStream([ev.track]);
            setSdkConnected(true);
            onWebRtcStatusChange?.("Tavus Daily WebRTC Active");
          } else if (ev.track.kind === "audio" && remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = new MediaStream([ev.track]);
          }
        };

        call.on("track-started", handleTrack);
        call.on("error", () => {
          if (!cancelled) {
            setUseIframeFallback(true);
            onWebRtcStatusChange?.("Tavus Daily Embed Mode");
          }
        });

        call
          .join({
            url: avatarInfo.stream_url,
            startAudioOff: !micOn,
            startVideoOff: !camOn,
          })
          .then(() => {
            if (!cancelled) {
              onWebRtcStatusChange?.("Tavus Daily Room Joined");
            }
          })
          .catch(() => {
            if (!cancelled) setUseIframeFallback(true);
          });

        return () => {
          cancelled = true;
          call.leave().catch(() => {});
          call.destroy().catch(() => {});
          dailyRef.current = null;
        };
      } catch {
        setUseIframeFallback(true);
      }
    }

    // 2. HeyGen LiveAvatar via official @heygen/liveavatar-web-sdk (LiveKit WebRTC)
    if (avatarInfo.provider === "liveavatar" && avatarInfo.session_token) {
      const la = new LiveAvatarSession(avatarInfo.session_token, {
        autoKeepAlive: true,
        voiceChat: { defaultMuted: !micOn },
      });
      liveAvatarRef.current = la;

      la.on(SessionEvent.SESSION_STREAM_READY, () => {
        if (!cancelled && remoteVideoRef.current) {
          la.attach(remoteVideoRef.current);
          setSdkConnected(true);
          onWebRtcStatusChange?.("LiveAvatar LiveKit WebRTC Active");
        }
      });

      la.start().catch((err) => {
        if (!cancelled) setSdkError(err instanceof Error ? err.message : "LiveAvatar WebRTC failed.");
      });

      return () => {
        cancelled = true;
        la.stop().catch(() => {});
        liveAvatarRef.current = null;
      };
    }

    // 3. Simli via official simli-client WebRTC/LiveKit SDK
    if (
      avatarInfo.provider === "simli" &&
      avatarInfo.session_token &&
      remoteVideoRef.current &&
      remoteAudioRef.current
    ) {
      const simli = new SimliClient(
        avatarInfo.session_token,
        remoteVideoRef.current,
        remoteAudioRef.current,
        null,
        LogLevel.ERROR,
        "livekit"
      );
      simliRef.current = simli;

      simli.on("start", () => {
        if (!cancelled) {
          setSdkConnected(true);
          onWebRtcStatusChange?.("Simli LiveKit WebRTC Active");
        }
      });
      simli.on("error", (detail) => {
        if (!cancelled) setSdkError(detail || "Simli WebRTC connection error.");
      });

      simli.start().catch((err) => {
        if (!cancelled) setSdkError(err instanceof Error ? err.message : "Simli start failed.");
      });

      return () => {
        cancelled = true;
        simli.stop().catch(() => {});
        simliRef.current = null;
      };
    }
  }, [avatarInfo, useIframeFallback, onWebRtcStatusChange]);

  // Publish / sync candidate microphone & camera state into the active WebRTC SDK room
  useEffect(() => {
    if (dailyRef.current) {
      try {
        dailyRef.current.setLocalAudio(micOn);
        dailyRef.current.setLocalVideo(camOn);
      } catch {
        // Ignore if call hasn't completed joining
      }
    }
    if (liveAvatarRef.current) {
      try {
        if (micOn) liveAvatarRef.current.voiceChat.unmute().catch(() => {});
        else liveAvatarRef.current.voiceChat.mute().catch(() => {});
      } catch {
        // Ignore
      }
    }
  }, [micOn, camOn]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !speakerOn;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = !speakerOn;
    }
  }, [speakerOn]);

  // Direct WebRTC stream rendering (Daily / LiveAvatar / Simli) OR Tavus iframe fallback
  if (avatarInfo?.configured && avatarInfo.provider === "tavus" && avatarInfo.stream_url && useIframeFallback) {
    return (
      <iframe
        src={avatarInfo.stream_url}
        title="Photorealistic AI Interviewer Stream"
        allow="camera; microphone; autoplay; display-capture"
        className="absolute inset-0 h-full w-full border-0"
      />
    );
  }

  if (
    avatarInfo?.configured &&
    ((avatarInfo.provider === "tavus" && avatarInfo.stream_url) ||
      ((avatarInfo.provider === "liveavatar" || avatarInfo.provider === "simli") &&
        avatarInfo.session_token))
  ) {
    return (
      <>
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          poster={interviewer?.preview_image_url ?? undefined}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <audio ref={remoteAudioRef} autoPlay />

        {!sdkConnected && (
          <div className="z-10 mx-auto max-w-md rounded-2xl border border-white/15 bg-black/75 p-4 text-center backdrop-blur-md space-y-2">
            <p className="inline-flex items-center gap-2 font-mono text-xs text-sky-300 font-semibold">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              {sdkError ? sdkError : `Connecting ${avatarInfo.provider.toUpperCase()} WebRTC Video...`}
            </p>
            {avatarInfo.provider === "tavus" && avatarInfo.stream_url && (
              <button
                type="button"
                onClick={() => setUseIframeFallback(true)}
                className="block mx-auto rounded-lg border border-white/20 bg-white/10 px-3 py-1 text-[11px] text-white hover:bg-white/20"
              >
                Switch to Provider Embedded Room
              </button>
            )}
          </div>
        )}
      </>
    );
  }

  // Looping host preview + honest provider status when no key is active or provider errored
  return (
    <div className="z-10 mx-auto max-w-xl px-6 text-center space-y-4">
      {interviewer?.preview_video_url ? (
        <div className="mx-auto w-56 aspect-video overflow-hidden rounded-xl border border-white/15 bg-black shadow-lg">
          <video
            src={interviewer.preview_video_url}
            poster={interviewer.preview_image_url ?? undefined}
            autoPlay
            muted
            loop
            playsInline
            className="h-full w-full object-cover"
          />
        </div>
      ) : (
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[0.12] bg-canvas accent-text">
          <Video className="h-7 w-7" />
        </div>
      )}

      <div>
        <h2 className="text-lg font-bold text-[#FAF8F5]">
          {interviewer?.name} — {interviewer?.role_title}
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          {interviewer?.specialty} • {interviewer?.accent}
        </p>
      </div>

      <div className="rounded-xl border border-white/[0.1] bg-canvas/90 p-4 text-left text-xs space-y-2">
        {avatarInfo === null ? (
          <>
            <p className="font-semibold accent-text flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
              Provisioning Photorealistic WebRTC Avatar Stream...
            </p>
            <p className="text-slate-300 leading-relaxed">
              Negotiating live video and audio tracks with{" "}
              <strong className="text-[#FAF8F5]">{interviewer?.name}</strong>.
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold text-amber-300">
              {avatarInfo.configured
                ? `Avatar Provider Status (${avatarInfo.provider})`
                : "Photorealistic Streaming Avatar Provider Not Configured"}
            </p>
            <p className="text-slate-300 leading-relaxed">{avatarInfo.message}</p>
            {avatarInfo.required_env_vars && avatarInfo.required_env_vars.length > 0 && (
              <p className="font-mono text-[11px] text-slate-400">
                Required backend .env keys: {avatarInfo.required_env_vars.join(", ")}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
