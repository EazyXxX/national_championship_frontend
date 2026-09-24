import { create } from "zustand";

const STORAGE_KEY = "legal-consent";

/**
 * Клиентский признак того, что пользователь принял политику обработки
 * персональных данных (152-ФЗ) и использование cookie.
 *
 * Значение дублируется в localStorage, чтобы баннер не показывался повторно:
 * это именно согласие на обработку технических данных (cookie), поэтому
 * хранение отметки на устройстве — часть самого механизма, а не лишний сбор.
 */
function readAccepted(): boolean {
  if (typeof window === "undefined") return true; // SSR: до гидратации не мигаем баннером
  try {
    return localStorage.getItem(STORAGE_KEY) === "accepted";
  } catch {
    return false;
  }
}

type LegalConsentState = {
  accepted: boolean;
  hasHydrated: boolean;
  hydrate: () => void;
  accept: () => void;
};

export const useLegalConsentStore = create<LegalConsentState>((set) => ({
  accepted: readAccepted(),
  hasHydrated: false,
  hydrate: () => set({ accepted: readAccepted(), hasHydrated: true }),
  accept: () => {
    try {
      localStorage.setItem(STORAGE_KEY, "accepted");
    } catch {
      // localStorage недоступен (приватный режим) — согласие живёт до перезагрузки.
    }
    set({ accepted: true, hasHydrated: true });
  },
}));
