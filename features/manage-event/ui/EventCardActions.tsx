"use client";

import { useState } from "react";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { MEDIA_CONTROL_CLASS } from "@/shared/ui/media-frame";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { toEventEditInitialData } from "../model/toEventEditInitialData";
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
    updatedAt?: string;
  };
  onChanged?: () => void | Promise<unknown>;
};

export function EventCardActions({ event, onChanged }: EventCardActionsProps) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 640px)");

  const openEdit = () => {
    setIsMenuOpen(false);
    setIsEditModalOpen(true);
  };

  const openDelete = () => {
    setIsMenuOpen(false);
    setIsDeleteModalOpen(true);
  };

  const popoverItems = (
    <div className="flex flex-col gap-1">
      <Button
        variant="ghost"
        className="justify-start gap-2"
        onClick={openEdit}
      >
        <Pencil className="h-4 w-4" />
        Редактировать
      </Button>
      <Button
        variant="ghost"
        className="justify-start gap-2 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
        onClick={openDelete}
      >
        <Trash2 className="h-4 w-4" />
        Удалить
      </Button>
    </div>
  );

  const triggerClassName = `absolute top-5 right-5 z-20 cursor-pointer border-0 p-1 shadow-none ${MEDIA_CONTROL_CLASS} transition-opacity duration-200 ${
    isMenuOpen
      ? "opacity-100"
      : "opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
  }`;

  return (
    <>
      {isDesktop ? (
        <Popover open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className={triggerClassName}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-40 p-2" align="end">
            {popoverItems}
          </PopoverContent>
        </Popover>
      ) : (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={triggerClassName}
            onClick={() => setIsMenuOpen(true)}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
          <Dialog open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <DialogContent className="!top-auto !right-0 !bottom-0 !left-0 !w-full !max-w-none !translate-x-0 !translate-y-0 rounded-b-none rounded-t-2xl border-x-0 border-b-0 p-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] duration-300 data-[state=closed]:slide-out-to-bottom data-[state=closed]:zoom-out-100 data-[state=open]:slide-in-from-bottom data-[state=open]:zoom-in-100">
              <div
                data-sheet-grab
                className="mx-auto mb-2 flex h-6 w-full shrink-0 touch-none items-center justify-center"
                aria-hidden
              >
                <div className="h-1 w-10 rounded-full bg-muted-foreground/35" />
              </div>
              <DialogHeader
                data-sheet-grab
                className="border-b border-border pr-10 pb-4 text-left touch-none"
              >
                <DialogTitle className="line-clamp-2 text-xl tracking-tight">
                  {event.title}
                </DialogTitle>
              </DialogHeader>
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  className="h-11 w-full !border-0 bg-black/10 text-foreground shadow-none hover:bg-black/16 dark:bg-white/14 dark:text-white dark:hover:bg-white/22"
                  onClick={openEdit}
                >
                  <Pencil className="h-4 w-4" />
                  Редактировать
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  className="h-11 w-full !border-0 shadow-none"
                  onClick={openDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  Удалить
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}

      <DeleteEventModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        eventId={event.id}
        eventName={event.title}
        onSuccess={onChanged}
      />

      <EditEventModal
        key={`${event.id}-${event.imageUrl}-${event.updatedAt ?? ""}`}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        eventId={event.id}
        initialData={toEventEditInitialData(event)}
        onSuccess={onChanged}
      />
    </>
  );
}
