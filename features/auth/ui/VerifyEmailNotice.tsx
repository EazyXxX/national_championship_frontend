"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { resendVerification } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { Button } from "@/shared/ui/button";
import { notify } from "@/shared/ui/notify";
import {
  formatResendWait,
  useResendCooldown,
} from "../model/useResendCooldown";

export function VerifyEmailNotice({ email }: { email: string }) {
  const [loading, setLoading] = useState(false);
  const { secondsLeft, cooling, start } = useResendCooldown(email, {
    persist: true,
  });

  const handleResend = async () => {
    if (!email || loading || cooling) return;
    setLoading(true);
    try {
      await resendVerification(email);
      start();
      notify.success("Письмо отправлено. Проверьте почту.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        start();
      }
      notify.error(
        error instanceof ApiError
          ? error.message
          : "Не удалось отправить письмо",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="confirm-email"
      className="scroll-mt-6 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3.5 text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-50"
    >
      <div className="flex flex-col gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <Mail
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-800 dark:text-amber-200"
            aria-hidden
          />
          <p className="text-sm leading-5">
            Подтвердите почту, чтобы записываться на события.
          </p>
        </div>
        <div className="flex sm:justify-center">
          <Button
            type="button"
            disabled={loading || cooling || !email}
            onClick={() => void handleResend()}
            className="h-9 w-full border-0 bg-amber-900 text-white shadow-none hover:bg-amber-800 dark:bg-amber-200 dark:text-amber-950 dark:hover:bg-amber-100 sm:w-[15.5rem]"
          >
            {loading
              ? "Отправляем…"
              : cooling
                ? formatResendWait(secondsLeft)
                : "Отправить письмо"}
          </Button>
        </div>
      </div>
    </div>
  );
}
