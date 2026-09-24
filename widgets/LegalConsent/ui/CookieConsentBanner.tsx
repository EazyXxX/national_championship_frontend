"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { useLegalConsentStore } from "../model/legalConsent.store";

/**
 * Плашка о cookie (152-ФЗ): используется авторизация через браузерные
 * хранилища, поэтому перед началом работы нужно явное согласие.
 * Фиксируется внизу экрана и не перекрывает контент после принятия.
 *
 * На странице политики `/legal` не показывается: фиксированная плашка
 * перекрывала бы текст политики, который пользователь как раз читает.
 */
export function CookieConsentBanner() {
  const pathname = usePathname();
  const accepted = useLegalConsentStore((s) => s.accepted);
  const hasHydrated = useLegalConsentStore((s) => s.hasHydrated);
  const hydrate = useLegalConsentStore((s) => s.hydrate);
  const accept = useLegalConsentStore((s) => s.accept);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (!hasHydrated || accepted || pathname === "/legal") return null;

  return (
    <div
      role="dialog"
      aria-label="Согласие на обработку cookie"
      className="fixed inset-x-0 bottom-0 z-40 print:hidden pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 rounded-xl border border-border/60 bg-popover/70 p-3 text-popover-foreground shadow-lg backdrop-blur-md max-sm:gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-4">
        <p className="text-xs leading-4 sm:text-sm sm:leading-5">
          Мы используем файлы cookie для корректной работы сайта. Продолжая
          пользоваться сайтом, вы соглашаетесь на их использование.
        </p>
        <div className="flex shrink-0 items-center justify-between gap-3 max-sm:gap-2">
          <Button
            type="button"
            onClick={accept}
            className="h-11 !border-0 shadow-none outline-none ring-0 max-sm:min-w-28 sm:h-9 sm:w-auto"
          >
            Принять
          </Button>
        </div>
      </div>
    </div>
  );
}
