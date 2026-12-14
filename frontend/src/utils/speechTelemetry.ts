export interface SpeechTelemetry {
  wordCount: number;
  wpm: number;
  paceStatus: "too_slow" | "optimal" | "fast";
  fillerCount: number;
  fillersFound: Record<string, number>;
  starSignals: {
    situation: boolean;
    task: boolean;
    action: boolean;
    result: boolean;
    hasMetrics: boolean;
  };
}

const FILLER_PATTERNS: Array<[string, RegExp]> = [
  ["um / uh", /\b(?:um+|uh+|er+)\b/gi],
  ["like", /\blike\b/gi],
  ["basically", /\bbasically\b/gi],
  ["actually", /\bactually\b/gi],
  ["you know", /\byou know\b/gi],
  ["sort of / kind of", /\b(?:sort of|kind of)\b/gi],
];

export function analyzeSpeechTurn(text: string, elapsedSeconds: number): SpeechTelemetry {
  const cleaned = text.trim();
  const words = cleaned ? cleaned.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const mins = Math.max(elapsedSeconds / 60, 0.25);
  const wpm = wordCount === 0 ? 0 : Math.min(260, Math.round(wordCount / mins));
  const paceStatus: SpeechTelemetry["paceStatus"] =
    wpm === 0 || wpm < 95 ? "too_slow" : wpm <= 160 ? "optimal" : "fast";

  const fillersFound: Record<string, number> = {};
  let fillerCount = 0;
  for (const [label, regex] of FILLER_PATTERNS) {
    const matches = cleaned.match(regex);
    if (matches && matches.length > 0) {
      fillersFound[label] = matches.length;
      fillerCount += matches.length;
    }
  }

  const lower = cleaned.toLowerCase();
  const starSignals = {
    situation: /\b(context|when|during|while|project|team|quarter|incident|outage|at my)\b/.test(lower),
    task: /\b(goal|task|responsible|needed to|objective|challenge|constraint|sla)\b/.test(lower),
    action: /\b(built|designed|implemented|refactored|migrated|benchmarked|configured|wrote|led|optimized)\b/.test(lower),
    result: /\b(result|reduced|improved|increased|saved|achieved|outcome|delivered|cut|faster)\b/.test(lower),
    hasMetrics: /(\d+%|\d+\s?(ms|s|x|k|rps|users|req|gb|mb)|\$\d+)/i.test(cleaned),
  };

  return {
    wordCount,
    wpm,
    paceStatus,
    fillerCount,
    fillersFound,
    starSignals,
  };
}
