"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { useMutation } from "@apollo/client";
import { DELETE_EVENT } from "../model/mutations";

type DeleteEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  eventId: number;
  eventName: string;
};

export function DeleteEventModal({ isOpen, onClose, eventId, eventName }: DeleteEventModalProps) {
  const [deleteEvent, { loading }] = useMutation(DELETE_EVENT, {
    onCompleted: () => {
      onClose();
    },
    refetchQueries: ['GetAllEvents']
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
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Удаление события</DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <p>Вы действительно хотите удалить событие {eventName}?</p>
        </div>
        <div className="flex justify-end space-x-2">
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
        </div>
      </DialogContent>
    </Dialog>
  );
} 