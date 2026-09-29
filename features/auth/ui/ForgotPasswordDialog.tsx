"use client";

import { Modal, ModalActions, MODAL_CONFIRM_CLASS } from "@/shared/ui/modal";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { FieldError } from "@/shared/ui/field-error";
import { notify } from "@/shared/ui/notify";
import { useEffect, useState } from "react";
import { forgotPassword } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { validateEmail } from "@/shared/lib/validation";
import {
  formatResendWait,
  useResendCooldown,
} from "../model/useResendCooldown";

interface ForgotPasswordDialogProps {
  open: boolean;
  email?: string;
  onOpenChange: (open: boolean) => void;
}

const ForgotPasswordDialog = ({
  open,
  email: initialEmail = "",
  onOpenChange,
}: ForgotPasswordDialogProps) => {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  /** Адрес, на который реально ушло письмо: не меняется при правке поля. */
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [resending, setResending] = useState(false);
  const {
    secondsLeft: resendSecondsLeft,
    cooling: resendCooling,
    start: startResendCooldown,
  } = useResendCooldown(email);

  useEffect(() => {
    if (!open) return;
    setEmail(initialEmail);
    setError("");
    setSubmitted(false);
    setSubmittedEmail("");
    setPending(false);
    setResending(false);
  }, [open, initialEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailError = validateEmail(email);
    setError(emailError);

    if (emailError || pending) return;

    const normalizedEmail = email.trim().toLowerCase();
    setPending(true);
    try {
      await forgotPassword(normalizedEmail);
      setSubmitted(true);
      setSubmittedEmail(normalizedEmail);
      startResendCooldown(normalizedEmail);
    } catch (err) {
      // ApiError уже содержит понятный текст (включая 429) из `apiFetch`.
      notify.error(
        err instanceof ApiError
          ? err.message
          : "Не удалось отправить письмо. Попробуйте позже.",
      );
    } finally {
      setPending(false);
    }
  };

  const handleResend = async () => {
    if (!submittedEmail || resending || resendCooling) return;
    setResending(true);
    try {
      await forgotPassword(submittedEmail);
      startResendCooldown(submittedEmail);
      notify.success("Письмо отправлено. Проверьте почту.");
    } catch (err) {
      // 429 — сервер уже отсчитывает свой лимит: синхронизируем таймер.
      if (err instanceof ApiError && err.status === 429) {
        startResendCooldown(submittedEmail);
      }
      notify.error(
        err instanceof ApiError
          ? err.message
          : "Не удалось отправить письмо. Попробуйте позже.",
      );
    } finally {
      setResending(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setError("");
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setEmail("");
      setError("");
      setSubmitted(false);
      setSubmittedEmail("");
    }
    onOpenChange(nextOpen);
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Восстановление пароля"
      description={
        submitted
          ? "Если письмо не придёт в течение нескольких минут, проверьте папку «Спам»"
          : "Введите ваш email, и мы отправим ссылку для восстановления пароля"
      }
      contentClassName="w-full sm:max-w-lg"
      onOpenAutoFocus={(event) => event.preventDefault()}
      footer={
        submitted ? (
          <Button
            type="button"
            className={MODAL_CONFIRM_CLASS}
            disabled={resending || resendCooling}
            onClick={() => void handleResend()}
          >
            {resending
              ? "Отправляем…"
              : resendCooling
                ? formatResendWait(resendSecondsLeft)
                : "Отправить письмо ещё раз"}
          </Button>
        ) : (
          <ModalActions
            confirmLabel="Восстановить"
            confirmType="submit"
            confirmForm="forgot-password-form"
            pending={pending}
            onCancel={() => handleOpenChange(false)}
          />
        )
      }
    >
      {submitted ? (
        <div className="py-6 text-center">
          <p>
            Инструкция по восстановлению пароля отправлена на{" "}
            <span className="font-medium break-all">{submittedEmail}</span>
          </p>
        </div>
      ) : (
        <form
          id="forgot-password-form"
          onSubmit={handleSubmit}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-2">
            <Input
              id="recovery-email"
              name="recovery-email"
              type="text"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Ваш e-mail"
              value={email}
              onChange={handleChange}
              disabled={pending}
              aria-invalid={Boolean(error)}
            />
            <FieldError>{error}</FieldError>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default ForgotPasswordDialog;
