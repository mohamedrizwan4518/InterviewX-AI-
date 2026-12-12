import { describe, expect, it } from "vitest";
import { buildInterviewWsUrl } from "./services/api";

describe("API helpers", () => {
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
});
