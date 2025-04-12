import { create } from 'zustand'

type AuthState = {
  isAuthorized: boolean
  token: string | null
  setAuth: (token: string) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthorized: false,
  token: null,
  setAuth: (token) => set({ isAuthorized: true, token }),
  logout: () => set({ isAuthorized: false, token: null }),
}))
