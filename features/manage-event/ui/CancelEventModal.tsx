"use client";

import { CircleAlert } from "lucide-react";
import { notify } from "@/shared/ui/notify";
import { ApiError } from "@/shared/api/http";
import { cancelEvent } from "@/entities/event";
import { ConfirmModal } from "@/shared/ui/confirm-modal";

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

  const handleCancelEvent = async () => {
    try {
      await cancelEvent(eventId);
      notify.success("Событие отменено");
      onClose();
      onSuccess?.();
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Ошибка при отмене события";
      notify.error(message);
      console.error("Error cancelling event:", error);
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
          <p>
            Событие «
            <span className="font-medium text-foreground">{eventName}</span>»
            будет отменено и скрыто из каталога. Регистрация закроется,
            подготовка соревнования остановится.
          </p>
          <p className="mt-3 flex items-start gap-2 font-medium text-amber-700 dark:text-amber-300">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            Откатить это действие будет нельзя.
          </p>
        </>
      }
      confirmLabel="Отменить"
      cancelLabel="Закрыть"
      variant="destructive"
      onConfirm={() => void handleCancelEvent()}
    />
  );
};
