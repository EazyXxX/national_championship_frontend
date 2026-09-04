"use client";

import { useState } from "react";
import { Ban, CircleAlert, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Modal, MODAL_CANCEL_CLASS } from "@/shared/ui/modal";
import { notify } from "@/shared/ui/notify";
import { ApiError } from "@/shared/api/http";
import { cancelEvent } from "@/entities/event";

const CANCEL_EVENT_BUTTON_CLASS =
  "h-11 w-full gap-1.5 border-red-300 text-red-700 hover:bg-red-50 hover:text-red-800 sm:h-9 sm:w-auto dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/30";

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
    <Modal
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
      contentClassName="sm:max-w-[425px]"
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            className={MODAL_CANCEL_CLASS}
            onClick={onClose}
            disabled={loading}
          >
            Не отменять
          </Button>
          <Button
            type="button"
            variant="outline"
            className={CANCEL_EVENT_BUTTON_CLASS}
            onClick={() => void handleCancelEvent()}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Ban className="h-3.5 w-3.5" />
            )}
            {loading ? "Отмена..." : "Отменить"}
          </Button>
        </>
      }
    >
      <div className="space-y-3 py-3 text-sm">
        <p className="text-muted-foreground">
          Регистрация закроется, подготовка соревнования остановится.
        </p>
        <p className="flex items-start gap-2 font-medium text-red-700 dark:text-red-300">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          Откатить это действие будет нельзя.
        </p>
      </div>
    </Modal>
  );
};
