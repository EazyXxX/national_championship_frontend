import { create } from "zustand";
import { getQueryClient } from "@/shared/lib/query";
import { clearStoredToken, getToken, setStoredToken } from "./getToken";
import type { SessionEndedReason } from "./session-ended";

type AuthState = {
  isAuthorized: boolean;
  token: string | null;
  hasHydrated: boolean;
  /**
   * Сессия оборвана сервером (401 после смены пароля, устаревший токен),
   * а не закрыта пользователем: UI показывает banner «Сессия завершена»
   * вместо молчаливого разлогина.
   */
  sessionEndedReason: SessionEndedReason | null;
  hydrate: () => void;
  setToken: (token: string) => void;
  logout: () => void;
  /** 401 с активным токеном: разлогинить и пометить причину. */
  endSession: (reason: SessionEndedReason) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  isAuthorized: false,
  token: null,
  hasHydrated: false,
  sessionEndedReason: null,
  hydrate: () => {
    const token = getToken();
    set({ isAuthorized: !!token, token, hasHydrated: true });
  },
  setToken: (token) => {
    setStoredToken(token);
    set({
      isAuthorized: true,
      token,
      hasHydrated: true,
      sessionEndedReason: null,
    });
  },
  logout: () => {
    clearStoredToken();
    set({
      isAuthorized: false,
      token: null,
      hasHydrated: true,
      sessionEndedReason: null,
    });
    getQueryClient().clear();
  },
  endSession: (reason) => {
    clearStoredToken();
    set({
      isAuthorized: false,
      token: null,
      hasHydrated: true,
      sessionEndedReason: reason,
    });
    getQueryClient().clear();
  },
}));
