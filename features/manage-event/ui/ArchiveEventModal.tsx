"use client";

import { useState } from "react";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { notify } from "@/shared/ui/notify";
import { ApiError } from "@/shared/api/http";
import { archiveEvent } from "@/entities/event";

type ArchiveEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  eventName: string;
  onSuccess?: () => void;
};

export const ArchiveEventModal = ({
  isOpen,
  onClose,
  eventId,
  eventName,
  onSuccess,
}: ArchiveEventModalProps) => {
  const [loading, setLoading] = useState(false);

  const handleArchive = async () => {
    setLoading(true);
    try {
      await archiveEvent(eventId);
      notify.success("Событие архивировано");
      onClose();
      onSuccess?.();
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Ошибка при архивации события";
      notify.error(message);
      console.error("Error archiving event:", error);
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
      title="Архивация события"
      description={
        <>
          Событие «
          <span className="font-medium text-foreground">{eventName}</span>» будет
          скрыто из каталога. История, сетки и награды сохранятся.
        </>
      }
      confirmLabel="Архивировать"
      confirmPendingLabel="Архивация..."
      pending={loading}
      onConfirm={() => void handleArchive()}
    />
  );
};
