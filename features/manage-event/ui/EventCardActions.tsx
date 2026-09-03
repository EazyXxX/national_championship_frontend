"use client";

import { useState } from "react";
import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Modal } from "@/shared/ui/modal";
import { MEDIA_CONTROL_CLASS } from "@/shared/ui/media-frame";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { toEventEditInitialData } from "../model/toEventEditInitialData";
import { ArchiveEventModal } from "./ArchiveEventModal";
import { DeleteEventModal } from "./DeleteEventModal";
import { EditEventModal } from "./EditEventModal";
import { UnarchiveEventModal } from "./UnarchiveEventModal";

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
    isOver?: boolean;
    archivedAt?: string | null;
  };
  onChanged?: () => void | Promise<unknown>;
};

export function EventCardActions({ event, onChanged }: EventCardActionsProps) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [isUnarchiveModalOpen, setIsUnarchiveModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const isArchived = Boolean(event.archivedAt);
  const canDelete = !event.isOver && !isArchived;

  const openEdit = () => {
    setIsMenuOpen(false);
    setIsEditModalOpen(true);
  };

  const openDelete = () => {
    setIsMenuOpen(false);
    setIsDeleteModalOpen(true);
  };

  const openArchive = () => {
    setIsMenuOpen(false);
    setIsArchiveModalOpen(true);
  };

  const openUnarchive = () => {
    setIsMenuOpen(false);
    setIsUnarchiveModalOpen(true);
  };

  const secondaryAction = isArchived ? (
    <Button
      variant="ghost"
      className="justify-start gap-2 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
      onClick={openUnarchive}
    >
      <ArchiveRestore className="h-4 w-4" />
      Разархивировать
    </Button>
  ) : canDelete ? (
    <Button
      variant="ghost"
      className="justify-start gap-2 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
      onClick={openDelete}
    >
      <Trash2 className="h-4 w-4" />
      Удалить
    </Button>
  ) : (
    <Button
      variant="ghost"
      className="justify-start gap-2 text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/40 dark:hover:text-amber-300"
      onClick={openArchive}
    >
      <Archive className="h-4 w-4" />
      Архивировать
    </Button>
  );

  const popoverItems = (
    <div className="flex flex-col gap-1">
      {!isArchived ? (
        <Button
          variant="ghost"
          className="justify-start gap-2"
          onClick={openEdit}
        >
          <Pencil className="h-4 w-4" />
          Редактировать
        </Button>
      ) : null}
      {secondaryAction}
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
          <PopoverContent className="w-48 p-2" align="end">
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
          <Modal
            open={isMenuOpen}
            onOpenChange={setIsMenuOpen}
            title={event.title}
          >
            <div className="flex flex-col gap-2">
              {!isArchived ? (
                <Button
                  type="button"
                  className="h-11 w-full !border-0 bg-black/10 text-foreground shadow-none hover:bg-black/16 dark:bg-white/14 dark:text-white dark:hover:bg-white/22"
                  onClick={openEdit}
                >
                  <Pencil className="h-4 w-4" />
                  Редактировать
                </Button>
              ) : null}
              {isArchived ? (
                <Button
                  type="button"
                  className="h-11 w-full !border-0 bg-emerald-500/15 text-emerald-700 shadow-none hover:bg-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:hover:bg-emerald-400/25"
                  onClick={openUnarchive}
                >
                  <ArchiveRestore className="h-4 w-4" />
                  Разархивировать
                </Button>
              ) : canDelete ? (
                <Button
                  type="button"
                  variant="destructive"
                  className="h-11 w-full !border-0 shadow-none"
                  onClick={openDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  Удалить
                </Button>
              ) : (
                <Button
                  type="button"
                  className="h-11 w-full !border-0 bg-amber-500/15 text-amber-700 shadow-none hover:bg-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/25"
                  onClick={openArchive}
                >
                  <Archive className="h-4 w-4" />
                  Архивировать
                </Button>
              )}
            </div>
          </Modal>
        </>
      )}

      <DeleteEventModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        eventId={event.id}
        eventName={event.title}
        onSuccess={onChanged}
      />

      <ArchiveEventModal
        isOpen={isArchiveModalOpen}
        onClose={() => setIsArchiveModalOpen(false)}
        eventId={event.id}
        eventName={event.title}
        onSuccess={onChanged}
      />

      <UnarchiveEventModal
        isOpen={isUnarchiveModalOpen}
        onClose={() => setIsUnarchiveModalOpen(false)}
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
