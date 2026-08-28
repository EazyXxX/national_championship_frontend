"use client";

import type { ReactNode } from "react";
import { Modal, ModalActions } from "@/shared/ui/modal";

export type ConfirmModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  cancelLabel?: string;
  confirmLabel: string;
  confirmPendingLabel?: string;
  pending?: boolean;
  variant?: "default" | "destructive";
  contentClassName?: string;
  onConfirm: () => void;
  onCancel?: () => void;
};

export function ConfirmModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  cancelLabel,
  confirmLabel,
  confirmPendingLabel,
  pending,
  variant = "default",
  contentClassName,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const handleCancel = () => {
    onCancel?.();
    onOpenChange(false);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      contentClassName={contentClassName ?? "sm:max-w-[425px]"}
      footer={
        <ModalActions
          cancelLabel={cancelLabel}
          confirmLabel={confirmLabel}
          confirmPendingLabel={confirmPendingLabel}
          pending={pending}
          variant={variant}
          onCancel={handleCancel}
          onConfirm={onConfirm}
        />
      }
    >
      {children}
    </Modal>
  );
}
