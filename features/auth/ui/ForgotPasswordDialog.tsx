"use client";

import { Modal } from "@/shared/ui/modal";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useState } from "react";
import { validateEmail } from "@/shared/lib/validation";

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

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Восстановление пароля"
      description="Введите ваш email, и мы отправим ссылку для восстановления пароля"
      contentClassName="sm:max-w-[400px]"
      footer={
        !submitted ? (
          <>
            <Button type="submit" form="forgot-password-form" className="w-full">Восстановить</Button>
            <Button type="button" variant="ghost" className="w-full mt-2" onClick={() => onOpenChange(false)}>Отмена</Button>
          </>
        ) : undefined
      }
    >
      {submitted ? (
        <div className="py-6 text-center">Инструкция по восстановлению пароля отправлена на указанный e-mail</div>
      ) : (
        <form id="forgot-password-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Input
              type="text"
              placeholder="Ваш e-mail"
              value={email}
              onChange={handleChange}
              className={error ? "border-red-500" : ""}
            />
            {error && <p className="text-red-500 text-sm">{error}</p>}
          </div>
        </form>
      )}
    </Modal>
  );
};

export default ForgotPasswordDialog; 