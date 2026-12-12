import { create } from "zustand";
import { api } from "../services/api";
import type { User } from "../types";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setTokens: (access: string, refresh: string) => void;
  fetchMe: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: Boolean(localStorage.getItem("interviewx_access_token")),
  isLoading: Boolean(localStorage.getItem("interviewx_access_token")),

  setTokens: (access, refresh) => {
    localStorage.setItem("interviewx_access_token", access);
    localStorage.setItem("interviewx_refresh_token", refresh);
    set({ isAuthenticated: true });
  },

  fetchMe: async () => {
    const token = localStorage.getItem("interviewx_access_token");
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }
    set({ isLoading: true });
    try {
      const { data } = await api.get<User>("/auth/me");
      set({ user: data, isAuthenticated: true, isLoading: false });
    } catch {
      localStorage.removeItem("interviewx_access_token");
      localStorage.removeItem("interviewx_refresh_token");
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  logout: async () => {
    const refresh = localStorage.getItem("interviewx_refresh_token");
    if (refresh) {
      try {
        await api.post("/auth/logout", { refresh_token: refresh });
      } catch {
        // Ignore network errors on logout
      }
    }
    localStorage.removeItem("interviewx_access_token");
    localStorage.removeItem("interviewx_refresh_token");
    set({ user: null, isAuthenticated: false, isLoading: false });
  },
}));
