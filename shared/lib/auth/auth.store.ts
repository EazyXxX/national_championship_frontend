import { create } from "zustand";
import { getQueryClient } from "@/shared/lib/query";
import { clearStoredToken, getToken, setStoredToken } from "./getToken";

type AuthState = {
  isAuthorized: boolean;
  token: string | null;
  hasHydrated: boolean;
  hydrate: () => void;
  setToken: (token: string) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  isAuthorized: false,
  token: null,
  hasHydrated: false,
  hydrate: () => {
    const token = getToken();
    set({ isAuthorized: !!token, token, hasHydrated: true });
  },
  setToken: (token) => {
    setStoredToken(token);
    set({ isAuthorized: true, token, hasHydrated: true });
  },
  logout: () => {
    clearStoredToken();
    set({ isAuthorized: false, token: null, hasHydrated: true });
    getQueryClient().clear();
  },
}));
