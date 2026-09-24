"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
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
  disabled?: boolean;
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
  disabled,
  variant = "default",
  contentClassName,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const handleCancel = () => {
    onCancel?.();
    onOpenChange(false);
  };

  const hasChildren = children != null && children !== false;
  // Description-only: body copy uses full width (header has pr-10 for close).
  const body = hasChildren ? (
    children
  ) : description ? (
    <div className="text-sm leading-relaxed text-muted-foreground">
      {description}
    </div>
  ) : null;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={hasChildren ? description : undefined}
      headerClassName="max-sm:pb-2 max-sm:[&_[data-slot=dialog-title]]:text-base"
      contentClassName={cn("sm:max-w-lg max-sm:pt-1", contentClassName)}
      bodyClassName="!flex-none"
      bodyInnerClassName="!pr-0"
      divided
      footer={
        <ModalActions
          cancelLabel={cancelLabel}
          confirmLabel={confirmLabel}
          confirmPendingLabel={confirmPendingLabel}
          pending={pending}
          disabled={disabled}
          variant={variant}
          onCancel={handleCancel}
          onConfirm={onConfirm}
        />
      }
    >
      {body}
    </Modal>
  );
}
