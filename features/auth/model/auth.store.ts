import { create } from "zustand";

type AuthState = {
  isAuthorized: boolean;
  token: string | null;
  setToken: (token: string) => void;
  logout: () => void;
};

// Безопасное получение значения из localStorage
const getStoredToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
};

export const useAuthStore = create<AuthState>((set) => ({
  isAuthorized: !!getStoredToken(),
  token: getStoredToken(),
  setToken: (token) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("token", token);
    }
    set({ isAuthorized: true, token });
  },
  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
    }
    set({ isAuthorized: false, token: null });
  },
}));
