"use client";

import { useState } from "react";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { notify } from "@/shared/ui/notify";
import { ApiError } from "@/shared/api/http";
import { unarchiveEvent } from "@/entities/event";

type UnarchiveEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  eventName: string;
  onSuccess?: () => void;
};

export const UnarchiveEventModal = ({
  isOpen,
  onClose,
  eventId,
  eventName,
  onSuccess,
}: UnarchiveEventModalProps) => {
  const [loading, setLoading] = useState(false);

  const handleUnarchive = async () => {
    setLoading(true);
    try {
      await unarchiveEvent(eventId);
      notify.success("Событие возвращено в каталог");
      onClose();
      onSuccess?.();
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Ошибка при разархивации события";
      notify.error(message);
      console.error("Error unarchiving event:", error);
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
      title="Разархивация события"
      description={
        <>
          Событие «
          <span className="font-medium text-foreground">{eventName}</span>» снова
          появится в основном каталоге.
        </>
      }
      confirmLabel="Разархивировать"
      confirmPendingLabel="Возврат..."
      pending={loading}
      onConfirm={() => void handleUnarchive()}
    />
  );
};
