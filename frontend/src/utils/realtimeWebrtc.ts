import { api } from "../services/api";

export interface OpenAIRealtimeCallbacks {
  onStateChange?: (state: "connecting" | "connected" | "speaking" | "listening" | "error" | "closed") => void;
  onCandidateTranscript?: (text: string) => void;
  onAiTranscriptDelta?: (delta: string) => void;
  onAiTranscriptDone?: (text: string) => void;
  onError?: (message: string) => void;
}

export class OpenAIRealtimeWebRTCClient {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private remoteAudio: HTMLAudioElement | null = null;
  private callbacks: OpenAIRealtimeCallbacks;
  private aiBuffer = "";

  constructor(callbacks: OpenAIRealtimeCallbacks) {
    this.callbacks = callbacks;
  }

  async connect(sessionId: string, localStream: MediaStream): Promise<{ connected: boolean; reason?: string }> {
    try {
      this.callbacks.onStateChange?.("connecting");
      const tokenRes = await api.post<{
        configured: boolean;
        ephemeral_token?: string;
        model?: string;
        message?: string;
      }>(`/interviews/${sessionId}/realtime-token`);

      if (!tokenRes.data.configured || !tokenRes.data.ephemeral_token) {
        this.callbacks.onStateChange?.("closed");
        return {
          connected: false,
          reason: tokenRes.data.message || "OpenAI Realtime token unavailable; using Gemini + Web Speech.",
        };
      }

      const ephemeralKey = tokenRes.data.ephemeral_token;
      const pc = new RTCPeerConnection();
      this.pc = pc;

      const audioEl = document.createElement("audio");
      audioEl.autoplay = true;
      this.remoteAudio = audioEl;
      pc.ontrack = (ev) => {
        audioEl.srcObject = ev.streams[0];
      };

      const audioTracks = localStream.getAudioTracks();
      if (audioTracks.length > 0) {
        pc.addTrack(audioTracks[0], localStream);
      }

      const dc = pc.createDataChannel("oai-events");
      this.dc = dc;

      dc.onopen = () => {
        this.callbacks.onStateChange?.("connected");
      };

      dc.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data) as {
            type?: string;
            delta?: string;
            transcript?: string;
          };
          if (msg.type === "input_audio_buffer.speech_started") {
            this.callbacks.onStateChange?.("listening");
          } else if (msg.type === "conversation.item.input_audio_transcription.completed" && msg.transcript) {
            this.callbacks.onCandidateTranscript?.(msg.transcript.trim());
          } else if (msg.type === "response.audio_transcript.delta" && msg.delta) {
            this.aiBuffer += msg.delta;
            this.callbacks.onStateChange?.("speaking");
            this.callbacks.onAiTranscriptDelta?.(this.aiBuffer);
          } else if (msg.type === "response.audio_transcript.done") {
            const finalText = (msg.transcript || this.aiBuffer).trim();
            this.aiBuffer = "";
            if (finalText) {
              this.callbacks.onAiTranscriptDone?.(finalText);
            }
            this.callbacks.onStateChange?.("listening");
          }
        } catch {
          // Ignore non-JSON telemetry frames
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const sdpResp = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${ephemeralKey}`,
          "Content-Type": "application/sdp",
        },
        body: offer.sdp,
      });

      if (!sdpResp.ok) {
        const errText = await sdpResp.text();
        this.disconnect();
        return {
          connected: false,
          reason: `OpenAI Realtime SDP exchange failed (${sdpResp.status}): ${errText.slice(0, 120)}`,
        };
      }

      const answerSdp = await sdpResp.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
      return { connected: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to initialize OpenAI Realtime WebRTC.";
      this.callbacks.onError?.(msg);
      this.disconnect();
      return { connected: false, reason: msg };
    }
  }

  interrupt(): void {
    if (this.dc?.readyState === "open") {
      this.dc.send(JSON.stringify({ type: "response.cancel" }));
    }
  }

  setOutputMuted(muted: boolean): void {
    if (this.remoteAudio) {
      this.remoteAudio.muted = muted;
    }
  }

  disconnect(): void {
    try {
      this.dc?.close();
      this.pc?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.dc = null;
    this.pc = null;
    if (this.remoteAudio) {
      this.remoteAudio.srcObject = null;
      this.remoteAudio = null;
    }
    this.callbacks.onStateChange?.("closed");
  }
}
