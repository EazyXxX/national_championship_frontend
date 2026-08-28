"use client";

import { useState } from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { DeleteEventModal } from "./DeleteEventModal";
import { EditEventModal } from "./EditEventModal";

type EventCardActionsProps = {
  event: {
    id: string;
    title: string;
    date: string;
    location: string;
    description?: string;
    imageUrl: string;
    imageUrls?: string[];
    images?: { id: string; imageUrl: string; eventId: string }[];
  };
  onChanged?: () => void;
};

export function EventCardActions({ event, onChanged }: EventCardActionsProps) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  return (
    <>
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={`absolute top-0 right-0 p-1 cursor-pointer rounded-full ${isPopoverOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition-opacity duration-200 hover:opacity-70 hover:bg-transparent dark:hover:bg-transparent`}
          >
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-40 p-2">
          <div className="flex flex-col gap-1">
            <Button
              variant="ghost"
              className="justify-start gap-2"
              onClick={() => {
                setIsEditModalOpen(true);
                setIsPopoverOpen(false);
              }}
            >
              <Pencil className="h-4 w-4" />
              Редактировать
            </Button>
            <Button
              variant="ghost"
              className="justify-start gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => {
                setIsDeleteModalOpen(true);
                setIsPopoverOpen(false);
              }}
            >
              <Trash2 className="h-4 w-4" />
              Удалить
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <DeleteEventModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        eventId={event.id}
        eventName={event.title}
        onSuccess={onChanged}
      />

      <EditEventModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        eventId={event.id}
        eventName={event.title}
        initialData={{
          title: event.title,
          description: event.description || "",
          date: new Date(event.date).toISOString().slice(0, 16),
          location: event.location,
          imageUrl: event.imageUrl,
          imageUrls: event.imageUrls,
          images: event.images,
        }}
        onSuccess={onChanged}
      />
    </>
  );
}
