"use client";

import { useState } from "react";
import { Modal } from "@/shared/ui/modal";
import { Button } from "@/shared/ui/button";
import { toast } from "sonner";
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
      toast.error(message);
      console.error("Error deleting event:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onOpenChange={onClose}
      title="Удаление события"
      description={`Вы действительно хотите удалить событие ${eventName}?`}
      contentClassName="sm:max-w-[425px]"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={loading}
          >
            {loading ? "Удаление..." : "Удалить"}
          </Button>
        </>
      }
    >
      <></>
    </Modal>
  );
};
