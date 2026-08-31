"use client";

import { Modal, ModalActions } from "@/shared/ui/modal";
import { Input } from "@/shared/ui/input";
import { FieldError } from "@/shared/ui/field-error";
import { useEffect, useState } from "react";
import { validateEmail } from "@/shared/lib/validation";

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

  useEffect(() => {
    if (!open) return;
    setEmail(initialEmail);
    setError("");
    setSubmitted(false);
  }, [open, initialEmail]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emailError = validateEmail(email);
    setError(emailError);

    if (emailError) return;

    // TODO: реализовать отправку email на восстановление пароля
    setSubmitted(true);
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
    }
    onOpenChange(nextOpen);
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Восстановление пароля"
      description="Введите ваш email, и мы отправим ссылку для восстановления пароля"
      contentClassName="w-full sm:max-w-lg"
      onOpenAutoFocus={(event) => event.preventDefault()}
      footer={
        !submitted ? (
          <ModalActions
            confirmLabel="Восстановить"
            confirmType="submit"
            confirmForm="forgot-password-form"
            onCancel={() => handleOpenChange(false)}
          />
        ) : undefined
      }
    >
      {submitted ? (
        <div className="py-6 text-center">
          Инструкция по восстановлению пароля отправлена на указанный e-mail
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
              onFocus={(event) => {
                const target = event.currentTarget;
                window.setTimeout(() => {
                  target.scrollIntoView({ block: "center", behavior: "smooth" });
                }, 350);
              }}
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
