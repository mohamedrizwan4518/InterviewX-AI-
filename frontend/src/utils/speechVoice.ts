export interface InterviewerVoiceOptions {
  gender?: "male" | "female" | string;
  slug?: string;
  accent?: string;
  language?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

const FEMALE_HINTS = [
  "female",
  "woman",
  "zira",
  "aria",
  "jenny",
  "sonia",
  "libby",
  "natasha",
  "neerja",
  "heera",
  "kalpana",
  "swara",
  "pallavi",
  "samantha",
  "victoria",
  "karen",
  "moira",
  "tessa",
  "fiona",
  "ava",
  "allison",
  "susan",
  "claire",
  "google us english",
  "google uk english female",
];

const MALE_HINTS = [
  "male",
  "man",
  "david",
  "mark",
  "guy",
  "ryan",
  "andrew",
  "brian",
  "christopher",
  "eric",
  "george",
  "daniel",
  "arthur",
  "rishi",
  "prabhat",
  "madhur",
  "valluvar",
  "alex",
  "fred",
  "tom",
  "google uk english male",
];

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) {
    h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function selectVoice(
  voices: SpeechSynthesisVoice[],
  { gender = "female", slug = "", accent = "", language = "English" }: InterviewerVoiceOptions
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const targetLangPrefix =
    language === "Tamil" ? "ta" : language === "Hindi" ? "hi" : "en";

  const langMatched = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(targetLangPrefix)
  );
  const pool = langMatched.length > 0 ? langMatched : voices;

  const wantFemale = gender.toLowerCase() === "female";
  const positiveHints = wantFemale ? FEMALE_HINTS : MALE_HINTS;
  const negativeHints = wantFemale ? MALE_HINTS : FEMALE_HINTS;

  let gendered = pool.filter((v) => {
    const n = v.name.toLowerCase();
    // Avoid "female" matching inside "male"
    if (!wantFemale && n.includes("female")) return false;
    return positiveHints.some((hint) => n.includes(hint));
  });

  if (gendered.length === 0) {
    gendered = pool.filter((v) => {
      const n = v.name.toLowerCase();
      return !negativeHints.some((hint) => n.includes(hint));
    });
  }

  const candidates = gendered.length > 0 ? gendered : pool;

  // Prefer accent region when available (e.g., British -> en-GB, Indian -> en-IN)
  const accLower = accent.toLowerCase();
  let accentFiltered = candidates;
  if (accLower.includes("british") || accLower.includes("uk")) {
    const gb = candidates.filter((v) => v.lang.toLowerCase().includes("gb"));
    if (gb.length > 0) accentFiltered = gb;
  } else if (accLower.includes("indian")) {
    const inV = candidates.filter((v) => v.lang.toLowerCase().includes("in"));
    if (inV.length > 0) accentFiltered = inV;
  }

  const idx = hashSlug(slug || gender) % accentFiltered.length;
  return accentFiltered[idx] ?? null;
}

export function speakAsInterviewer(text: string, opts: InterviewerVoiceOptions = {}): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    opts.onEnd?.();
    return;
  }

  const runSpeak = () => {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const chosen = selectVoice(voices, opts);

    if (chosen) {
      utter.voice = chosen;
      utter.lang = chosen.lang;
    } else {
      utter.lang =
        opts.language === "Tamil" ? "ta-IN" : opts.language === "Hindi" ? "hi-IN" : "en-US";
    }

    const wantFemale = (opts.gender || "female").toLowerCase() === "female";
    const h = hashSlug(opts.slug || "");
    // Give each persona distinct cadence & pitch even if OS only has 1-2 voices installed
    utter.pitch = wantFemale
      ? 1.06 + (h % 3) * 0.04
      : 0.88 + (h % 3) * 0.04;
    utter.rate = 0.96 + (h % 3) * 0.03;

    if (opts.onStart) utter.onstart = opts.onStart;
    if (opts.onEnd) {
      utter.onend = opts.onEnd;
      utter.onerror = opts.onEnd;
    }
    window.speechSynthesis.speak(utter);
  };

  if (window.speechSynthesis.getVoices().length === 0) {
    let spoken = false;
    const handleVoices = () => {
      if (spoken) return;
      spoken = true;
      window.speechSynthesis.removeEventListener("voiceschanged", handleVoices);
      runSpeak();
    };
    window.speechSynthesis.addEventListener("voiceschanged", handleVoices);
    window.setTimeout(handleVoices, 200);
  } else {
    runSpeak();
  }
}
