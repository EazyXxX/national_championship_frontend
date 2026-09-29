"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useAuthStore } from "@/shared/lib/auth";

const REASON_MESSAGES: Record<"password-changed" | "expired", string> = {
  "password-changed":
    "Пароль изменён — сессия завершена. Войдите с новым паролем.",
  expired: "Сессия завершена. Войдите в аккаунт заново.",
};

/**
 * Banner «Сессия завершена» — вместо молчаливого разлогина.
 *
 * Появляется, когда сервер отклонил ещё бывший у клиента токен (401):
 * пароль сброшен (этим или другим устройством) либо токен устарел.
 * Рядовой logout пользователя баннер не показывает: у той причины
 * sessionEndedReason остаётся null.
 */
export function SessionEndedBanner() {
  const sessionEndedReason = useAuthStore((s) => s.sessionEndedReason);
  const router = useRouter();
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // На новую причину баннер показывается снова: иначе после первого
  // «крестика» дальнейшие принудительные разлогины были бы молчаливыми.
  useEffect(() => {
    setDismissed(false);
  }, [sessionEndedReason]);

  const visible = mounted && sessionEndedReason !== null && !dismissed;

  if (!visible || !sessionEndedReason) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-0 z-[60] flex justify-center px-3 pt-3"
    >
      <div className="flex w-full max-w-lg items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-amber-950 shadow-lg dark:border-amber-700/70 dark:bg-amber-950/95 dark:text-amber-50">
        <p className="flex-1 text-sm leading-5">
          {REASON_MESSAGES[sessionEndedReason]}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              useAuthStore.setState({ sessionEndedReason: null });
              router.push("/account");
              if (pathname === "/account") router.refresh();
            }}
            className="rounded-md px-2 py-1 text-sm font-medium underline decoration-amber-500/60 underline-offset-4 hover:decoration-amber-500"
          >
            Войти
          </button>
          <button
            type="button"
            aria-label="Скрыть уведомление"
            onClick={() => setDismissed(true)}
            className="rounded-md p-1 hover:bg-amber-900/10 dark:hover:bg-amber-100/10"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
