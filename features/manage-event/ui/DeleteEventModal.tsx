"use client";

import { useState } from "react";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { notify } from "@/shared/ui/notify";
import { ApiError } from "@/shared/api/http";
import { deleteEvent } from "@/entities/event";

type DeleteEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  eventName: string;
  onSuccess?: () => void;
};

export const DeleteEventModal = ({
  isOpen,
  onClose,
  eventId,
  eventName,
  onSuccess,
}: DeleteEventModalProps) => {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    try {
      await deleteEvent(eventId);
      onClose();
      onSuccess?.();
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Ошибка при удалении события";
      notify.error(message);
      console.error("Error deleting event:", error);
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
      title="Удаление события"
      description={
        <>
          Вы действительно хотите удалить событие «
          <span className="font-medium text-foreground">{eventName}</span>»?
        </>
      }
      confirmLabel="Удалить"
      confirmPendingLabel="Удаление..."
      pending={loading}
      variant="destructive"
      onConfirm={() => void handleDelete()}
    />
  );
};
