import { create } from "zustand";

type AuthState = {
  isAuthorized: boolean;
  token: string | null;
  setToken: (token: string) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  isAuthorized: !!localStorage.getItem("token"),
  token: localStorage.getItem("token"),
  setToken: (token) => {
    localStorage.setItem("token", token);
    set({ isAuthorized: true, token });
  },
  logout: () => {
    localStorage.removeItem("token");
    set({ isAuthorized: false, token: null });
  },
}));
