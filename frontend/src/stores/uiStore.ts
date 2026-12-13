import { create } from "zustand";
import { TRANSLATIONS, type UiLanguage } from "../i18n/translations";

export type StudioTheme = "navy-gold" | "carbon-amber" | "espresso-copper";

const VALID_THEMES: StudioTheme[] = ["navy-gold", "carbon-amber", "espresso-copper"];

interface UiState {
  language: UiLanguage;
  theme: StudioTheme;
  setLanguage: (lang: UiLanguage) => void;
  setTheme: (theme: StudioTheme) => void;
}

const savedLang =
  typeof localStorage !== "undefined"
    ? ((localStorage.getItem("interviewx_ui_lang") as UiLanguage | null) ?? "English")
    : "English";

const savedTheme =
  typeof localStorage !== "undefined"
    ? ((localStorage.getItem("interviewx_studio_theme") as StudioTheme | null) ?? "navy-gold")
    : "navy-gold";

const initialTheme: StudioTheme = VALID_THEMES.includes(savedTheme) ? savedTheme : "navy-gold";

if (typeof document !== "undefined") {
  document.documentElement.setAttribute("data-theme", initialTheme);
}

export const useUiStore = create<UiState>((set) => ({
  language: savedLang in TRANSLATIONS ? savedLang : "English",
  theme: initialTheme,
  setLanguage: (lang) => {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("interviewx_ui_lang", lang);
    }
    set({ language: lang });
  },
  setTheme: (theme) => {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("interviewx_studio_theme", theme);
    }
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", theme);
    }
    set({ theme });
  },
}));
