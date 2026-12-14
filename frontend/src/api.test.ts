import { describe, expect, it } from "vitest";
import { EMPTY_PROFILE_DRAFT, toDossierPayload } from "./components/CandidateProfileEditor";
import { TRANSLATIONS } from "./i18n/translations";
import { buildInterviewWsUrl, resolveMediaUrl } from "./services/api";
import { analyzeSpeechTurn } from "./utils/speechTelemetry";
import { selectVoice } from "./utils/speechVoice";

describe("API helpers & platform utilities", () => {
  it("constructs a WebSocket interview URL", () => {
    const store = {
      getItem: () => "demo-jwt-token",
    };
    Object.defineProperty(globalThis, "localStorage", { value: store, writable: true });
    Object.defineProperty(globalThis, "window", {
      value: { location: { protocol: "http:", host: "localhost:5173" } },
      writable: true,
    });

    const url = buildInterviewWsUrl("session-123");
    expect(url).toBe("ws://localhost:5173/ws/interview/session-123?token=demo-jwt-token");
  });

  it("resolves relative and absolute media URLs safely", () => {
    expect(resolveMediaUrl(null)).toBeNull();
    expect(resolveMediaUrl("https://cdn.tavus.io/thumb.jpg")).toBe("https://cdn.tavus.io/thumb.jpg");
    expect(resolveMediaUrl("/api/v1/auth/photos/u1/pic.png")).toBe("/api/v1/auth/photos/u1/pic.png");
  });

  it("strips blank entries in toDossierPayload while keeping valid items", () => {
    const payload = toDossierPayload({
      ...EMPTY_PROFILE_DRAFT,
      location: "Puducherry, India",
      skills: ["Python", "FastAPI"],
      education: [
        { degree: "B.Tech", institution: "ACET", field_of_study: "CSE", year: "2026", grade: "8.9" },
        { degree: "", institution: "", field_of_study: "", year: "", grade: "" },
      ],
      projects: [
        { name: "Aegis AI", tech_stack: "Python", description: "Semantic Firewall", link: "" },
      ],
      certifications: [
        { name: "Microsoft Fabric", issuer: "Microsoft", year: "2025", credential_id: "" },
        { name: "", issuer: "", year: "", credential_id: "" },
      ],
      achievements: ["Hackathon Winner", ""],
    });

    expect(payload.location).toBe("Puducherry, India");
    expect(payload.education).toHaveLength(1);
    expect(payload.projects).toHaveLength(1);
    expect(payload.certifications).toHaveLength(1);
    expect(payload.achievements).toEqual(["Hackathon Winner"]);
  });

  it("provides full multilingual dictionary keys across English, Tamil, and Hindi", () => {
    const baseKeys = Object.keys(TRANSLATIONS.English).sort();
    expect(Object.keys(TRANSLATIONS.Tamil).sort()).toEqual(baseKeys);
    expect(Object.keys(TRANSLATIONS.Hindi).sort()).toEqual(baseKeys);
  });

  it("assigns distinct gender-matched voices instead of defaulting every interviewer to male", () => {
    const mockVoices = [
      { name: "Microsoft David - English (United States)", lang: "en-US" },
      { name: "Microsoft Zira - English (United States)", lang: "en-US" },
      { name: "Microsoft Sonia Online (Natural) - English (United Kingdom)", lang: "en-GB" },
      { name: "Microsoft Ryan Online (Natural) - English (United Kingdom)", lang: "en-GB" },
    ] as unknown as SpeechSynthesisVoice[];

    const femaleHost = selectVoice(mockVoices, {
      gender: "female",
      slug: "claire-hr",
      accent: "British English",
      language: "English",
    });
    expect(femaleHost?.name).toContain("Sonia");

    const maleHost = selectVoice(mockVoices, {
      gender: "male",
      slug: "marcus-eng",
      accent: "American English",
      language: "English",
    });
    expect(maleHost?.name).toContain("David");
  });

  it("computes real-time WPM pace, filler-word radar, and STAR+metrics signals", () => {
    const tele = analyzeSpeechTurn(
      "During our Q3 outage, I was responsible for the API gateway and um I basically designed a Redis rate limiter that reduced p99 latency by 42% for 50k users.",
      30
    );
    expect(tele.wordCount).toBeGreaterThan(20);
    expect(tele.wpm).toBeGreaterThan(40);
    expect(tele.fillerCount).toBe(2);
    expect(tele.fillersFound["um / uh"]).toBe(1);
    expect(tele.fillersFound["basically"]).toBe(1);
    expect(tele.starSignals.situation).toBe(true);
    expect(tele.starSignals.action).toBe(true);
    expect(tele.starSignals.result).toBe(true);
    expect(tele.starSignals.hasMetrics).toBe(true);
  });
});
