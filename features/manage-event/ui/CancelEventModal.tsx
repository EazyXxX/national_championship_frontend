"use client";

import { useState } from "react";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { notify } from "@/shared/ui/notify";
import { ApiError } from "@/shared/api/http";
import { cancelEvent } from "@/entities/event";

type CancelEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  eventName: string;
  onSuccess?: () => void;
};

export const CancelEventModal = ({
  isOpen,
  onClose,
  eventId,
  eventName,
  onSuccess,
}: CancelEventModalProps) => {
  const [loading, setLoading] = useState(false);

  const handleCancelEvent = async () => {
    setLoading(true);
    try {
      await cancelEvent(eventId);
      notify.success("Событие отменено");
      onClose();
      onSuccess?.();
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Ошибка при отмене события";
      notify.error(message);
      console.error("Error cancelling event:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmModal
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Отмена события"
      description={
        <>
          Событие «
          <span className="font-medium text-foreground">{eventName}</span>» будет
          отменено и скрыто из каталога.
        </>
      }
      cancelLabel="Не отменять"
      confirmLabel="Отменить событие"
      confirmPendingLabel="Отмена..."
      pending={loading}
      variant="destructive"
      onConfirm={() => void handleCancelEvent()}
    />
  );
};
