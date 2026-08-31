"use client";

import { Modal, ModalActions } from "@/shared/ui/modal";
import { Input } from "@/shared/ui/input";
import { FieldError } from "@/shared/ui/field-error";
import { useState } from "react";
import { validateEmail } from "@/shared/lib/validation";
import { AUTH_DIALOG_CLASS } from "./authDialogClass";

interface ForgotPasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ForgotPasswordDialog = ({ open, onOpenChange }: ForgotPasswordDialogProps) => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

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
      contentClassName={AUTH_DIALOG_CLASS}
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
        <div className="py-6 text-center">Инструкция по восстановлению пароля отправлена на указанный e-mail</div>
      ) : (
        <form id="forgot-password-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Input
              type="email"
              autoComplete="email"
              placeholder="Ваш e-mail"
              value={email}
              onChange={handleChange}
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