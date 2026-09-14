import type { UserProfile } from "./types";

const SNAPSHOT_KEY = "me-snapshot";
const SNAPSHOT_TTL_MS = 5 * 60 * 1000;

type MeSnapshot = { at: number; me: UserProfile };

/**
 * Лёгкий кэш `/auth/me` в localStorage. Позволяет синхронно подпитать кэш
 * TanStack Query до первого рендера, чтобы шапка, админ-меню и зависящий от
 * профиля UI не «поп-инялись» после ответа сервера.
 *
 * Хранится короткий TTL (5 минут) и только при наличии токена — сессия не
 * «застревает» навсегда, а устаревший профиль быстро заменяется свежим.
 */

export function saveMeSnapshot(me: UserProfile): void {
  if (typeof window === "undefined") return;
  try {
    const snapshot: MeSnapshot = { at: Date.now(), me };
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // localStorage недоступен (приватный режим и т.п.) — просто не кэшируем.
  }
}

export function loadMeSnapshot(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MeSnapshot>;
    if (!parsed.me || !parsed.at) return null;
    if (Date.now() - parsed.at > SNAPSHOT_TTL_MS) return null;
    return parsed.me;
  } catch {
    return null;
  }
}

export function clearMeSnapshot(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SNAPSHOT_KEY);
  } catch {
    // ignore
  }
}
