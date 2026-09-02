"use client";

import { useState } from "react";
import { resendVerification } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { Button } from "@/shared/ui/button";
import {
  NoticeBanner,
  noticeBannerPrimaryButtonClassName,
} from "@/shared/ui/notice-banner";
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
    <NoticeBanner
      variant="required"
      id="confirm-email"
      className="scroll-mt-6"
      message="Подтвердите почту, чтобы записываться на события."
      action={
        <div className="flex sm:justify-center">
          <Button
            type="button"
            disabled={loading || cooling || !email}
            onClick={() => void handleResend()}
            className={noticeBannerPrimaryButtonClassName("required")}
          >
            {loading
              ? "Отправляем…"
              : cooling
                ? formatResendWait(secondsLeft)
                : "Отправить письмо"}
          </Button>
        </div>
      }
    />
  );
}
