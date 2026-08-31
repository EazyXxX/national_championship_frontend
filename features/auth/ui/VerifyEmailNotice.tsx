"use client";

import { useState } from "react";
import { resendVerification } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { Button } from "@/shared/ui/button";
import { notify } from "@/shared/ui/notify";

export function VerifyEmailNotice({
  email,
  compact = false,
}: {
  email: string;
  compact?: boolean;
}) {
  const [loading, setLoading] = useState(false);

  const handleResend = async () => {
    setLoading(true);
    try {
      await resendVerification(email);
      notify.success("Письмо отправлено. Проверьте почту.");
    } catch (error) {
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
    <div className="w-full rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100">
      <p>
        Подтвердите почту {email}
        {compact
          ? ", чтобы записаться на событие."
          : ", чтобы записываться на события."}
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={loading}
        onClick={() => void handleResend()}
        className="mt-3 h-11 w-full sm:h-9 sm:w-auto"
      >
        {loading ? "Отправляем…" : "Отправить письмо ещё раз"}
      </Button>
    </div>
  );
}
