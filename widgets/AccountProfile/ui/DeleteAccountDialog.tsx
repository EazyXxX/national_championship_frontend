"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { deleteAccount } from "@/entities/user";
import { useAuthStore } from "@/shared/lib/auth";
import { notify } from "@/shared/ui/notify";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { Input } from "@/shared/ui/input";
import { cn } from "@/shared/lib/utils";

type DeleteAccountDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
};

/**
 * Подтверждение безвозвратного удаления аккаунта (152-ФЗ, ст. 21):
 * после успешного `DELETE /users/me` сессия завершается, пользователь
 * уходит на главную. Кнопка активируется только точным совпадением email.
 */
export function DeleteAccountDialog({
  open,
  onOpenChange,
  email,
}: DeleteAccountDialogProps) {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);

  // Закрытие или повторное открытие сбрасывает недоведённую попытку.
  useEffect(() => {
    if (!open) {
      setConfirmation("");
      setPending(false);
    }
  }, [open]);

  const trimmed = confirmation.trim().toLowerCase();
  const target = email.toLowerCase();
  const hasMismatch = trimmed.length > 0 && trimmed !== target;
  const isConfirmed = trimmed === target && target.length > 0;

  const handleConfirm = async () => {
    if (!isConfirmed || pending) return;
    setPending(true);
    try {
      await deleteAccount();
      logout();
      notify.success("Аккаунт удалён");
      router.push("/");
    } catch (err) {
      notify.error("Не удалось удалить аккаунт. Попробуйте позже.");
      console.error(err);
      setPending(false);
    }
  };

  return (
    <ConfirmModal
      open={open}
      onOpenChange={onOpenChange}
      title="Удаление аккаунта"
      confirmLabel="Удалить аккаунт"
      confirmPendingLabel="Удаление..."
      variant="destructive"
      pending={pending}
      disabled={!isConfirmed}
      onConfirm={() => {
        void handleConfirm();
      }}
    >
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Аккаунт и личные данные, включая загруженные документы, будут{" "}
          <span className="font-medium text-foreground">
            удалены безвозвратно
          </span>
          . Протоколы и результаты прошедших соревнований сохранятся.
        </p>

        <div className="space-y-2">
          <label
            htmlFor="delete-account-confirmation"
            className="block text-sm leading-relaxed text-muted-foreground"
          >
            Для подтверждения введите адрес электронной почты аккаунта:{" "}
            <span className="font-medium text-foreground">{email}</span>
          </label>
          <Input
            id="delete-account-confirmation"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            placeholder={email}
            autoComplete="off"
            disabled={pending}
            aria-invalid={hasMismatch}
            aria-describedby={
              hasMismatch ? "delete-account-mismatch" : undefined
            }
          />
          {/* Место под ошибку зарезервировано: окно не «прыгает» при её появлении. */}
          <p
            id="delete-account-mismatch"
            role="alert"
            className={cn(
              "min-h-5 text-sm text-[var(--main-red)]",
              !hasMismatch && "invisible",
            )}
          >
            {hasMismatch ? "Адрес электронной почты не совпадает" : ""}
          </p>
        </div>
      </div>
    </ConfirmModal>
  );
}
