import { create } from "zustand";
import { TRANSLATIONS, type UiLanguage } from "../i18n/translations";

interface UiState {
  language: UiLanguage;
  setLanguage: (lang: UiLanguage) => void;
}

const saved =
  typeof localStorage !== "undefined"
    ? ((localStorage.getItem("interviewx_ui_lang") as UiLanguage | null) ?? "English")
    : "English";

export const useUiStore = create<UiState>((set) => ({
  language: saved in TRANSLATIONS ? saved : "English",
  setLanguage: (lang) => {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("interviewx_ui_lang", lang);
    }
    set({ language: lang });
  },
}));
