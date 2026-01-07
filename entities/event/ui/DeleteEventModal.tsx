"use client";

import { Modal } from "@/shared/ui/modal";
import { Button } from "@/shared/ui/button";
import { useMutation } from "@apollo/client";
import { DELETE_EVENT } from "../model/mutations";
import { GET_ALL_EVENTS } from "../model/queries";

type Event = {
  id: string;
  title: string;
  date: string;
  imageUrl: string | null;
  imageUrls?: string[] | null;
  location: string;
  description?: string;
};

type EventsData = {
  events: Event[];
};

type DeleteEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  eventName: string;
};

export const DeleteEventModal = ({ isOpen, onClose, eventId, eventName }: DeleteEventModalProps) => {
  const [deleteEvent, { loading }] = useMutation(DELETE_EVENT, {
    onCompleted: () => {
      onClose();
    },
    update: (cache, { data: { deleteEvent } }) => {
      try {
        const existingEvents = cache.readQuery<EventsData>({ query: GET_ALL_EVENTS });
        if (existingEvents) {
          // Удаляем событие из списка по ID
          cache.writeQuery<EventsData>({
            query: GET_ALL_EVENTS,
            data: {
              events: existingEvents.events.filter(
                (event) => String(event.id) !== String(deleteEvent.id)
              )
            }
          });
        }
      } catch (error) {
        console.error("Error updating cache after deleting event:", error);
      }
    }
  });

  const handleDelete = async () => {
    try {
      await deleteEvent({
        variables: {
          id: eventId
        }
      });
    } catch (error) {
      console.error('Error deleting event:', error);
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