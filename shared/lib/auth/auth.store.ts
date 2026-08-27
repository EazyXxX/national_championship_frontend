import { create } from "zustand";
import { clearStoredToken, getToken, setStoredToken } from "./getToken";

type AuthState = {
  isAuthorized: boolean;
  token: string | null;
  setToken: (token: string) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  isAuthorized: !!getToken(),
  token: getToken(),
  setToken: (token) => {
    setStoredToken(token);
    set({ isAuthorized: true, token });
  },
  logout: () => {
    clearStoredToken();
    set({ isAuthorized: false, token: null });
  },
}));
