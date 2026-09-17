"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  Ban,
  MoreHorizontal,
  Pencil,
  Scale,
  Trash2,
} from "lucide-react";
import { eventStageLock } from "@/entities/event";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Modal } from "@/shared/ui/modal";
import { MEDIA_CONTROL_CLASS } from "@/shared/ui/media-frame";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { cn } from "@/shared/lib/utils";
import { toEventEditInitialData } from "../model/toEventEditInitialData";
import { ArchiveEventModal } from "./ArchiveEventModal";
import { CancelEventModal } from "./CancelEventModal";
import { DeleteEventModal } from "./DeleteEventModal";
import { EditEventModal } from "./EditEventModal";
import { UnarchiveEventModal } from "./UnarchiveEventModal";

type ManageableEvent = {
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
  startedAt?: string | null;
  archivedAt?: string | null;
  cancelledAt?: string | null;
  canDelete?: boolean;
  canArchive?: boolean;
  canCancel?: boolean;
  /** Карточку можно править только до старта соревнования. */
  canEdit?: boolean;
};

type EventCardActionsProps = {
  event: ManageableEvent;
  onChanged?: () => void | Promise<unknown>;
  /**
   * menu — overlay on catalog card
   * toolbar — inline buttons (desktop event page)
   * sheet — one “Управление” button → action sheet (mobile event page)
   */
  variant?: "menu" | "toolbar" | "sheet";
  /** Required for sheet: link to admin panel. */
  adminHref?: string;
  /** Optional label override for the admin link. */
  adminLabel?: string;
};

const toolbarBtnClass = "h-11 w-full border-0 shadow-none sm:h-8 sm:w-auto";

const sheetBtnClass =
  "h-11 w-full !border-0 shadow-none";

export function EventCardActions({
  event,
  onChanged,
  variant = "menu",
  adminHref,
  adminLabel = "Администрировать",
}: EventCardActionsProps) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isUnarchiveModalOpen, setIsUnarchiveModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const isArchived = Boolean(event.archivedAt);
  const canDelete = event.canDelete === true;
  const canArchive = event.canArchive === true;
  const canCancel = event.canCancel === true;
  /**
   * Карточка правится только до старта: после него название, дата, место и
   * галерея — часть зафиксированных итогов, и бэкенд отвечает 409. Флаг
   * приходит с сервера (`canEdit`), а если ответ его не содержал (кэш),
   * решает та же политика, что и на досках (`paymentsLocked` закрывается
   * стартом, как и карточка).
   */
  const canEdit = event.canEdit ?? !eventStageLock(event).paymentsLocked;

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

  const openCancel = () => {
    setIsMenuOpen(false);
    setIsCancelModalOpen(true);
  };

  const openUnarchive = () => {
    setIsMenuOpen(false);
    setIsUnarchiveModalOpen(true);
  };

  const sheetLifecycleButton = isArchived ? (
    <Button
      type="button"
      className={cn(
        sheetBtnClass,
        "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:hover:bg-emerald-400/25",
      )}
      onClick={openUnarchive}
    >
      <ArchiveRestore className="h-4 w-4" />
      Разархивировать
    </Button>
  ) : canDelete ? (
    <Button
      type="button"
      variant="destructive"
      className={sheetBtnClass}
      onClick={openDelete}
    >
      <Trash2 className="h-4 w-4" />
      Удалить
    </Button>
  ) : canCancel ? (
    <Button
      type="button"
      variant="destructive"
      className={sheetBtnClass}
      onClick={openCancel}
    >
      <Ban className="h-4 w-4" />
      Отменить
    </Button>
  ) : canArchive ? (
    <Button
      type="button"
      className={cn(
        sheetBtnClass,
        "bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/25",
      )}
      onClick={openArchive}
    >
      <Archive className="h-4 w-4" />
      Архивировать
    </Button>
  ) : null;

  const modals = (
    <>
      <DeleteEventModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        eventId={event.id}
        eventName={event.title}
        onSuccess={onChanged}
      />

      <CancelEventModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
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

  if (variant === "sheet") {
    return (
      <>
        <div className="flex w-full flex-row items-stretch gap-2">
          {adminHref ? (
            <Button
              asChild
              className="h-11 min-w-0 flex-1 bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
            >
              <Link href={adminHref}>
                <Scale className="h-4 w-4" />
                {adminLabel}
              </Link>
            </Button>
          ) : null}
          <Button
            type="button"
            aria-label="Ещё действия"
            className="h-11 w-11 shrink-0 !border-0 bg-black/10 text-foreground shadow-none hover:bg-black/16 dark:bg-white/14 dark:text-white dark:hover:bg-white/22"
            onClick={() => setIsMenuOpen(true)}
          >
            <MoreHorizontal className="h-5 w-5" />
          </Button>
        </div>
        <Modal
          open={isMenuOpen}
          onOpenChange={setIsMenuOpen}
          title="Действия с событием"
        >
          <div className="flex flex-col gap-2">
            {canEdit ? (
              <Button
                type="button"
                className={cn(
                  sheetBtnClass,
                  "bg-black/10 text-foreground hover:bg-black/16 dark:bg-white/14 dark:text-white dark:hover:bg-white/22",
                )}
                onClick={openEdit}
              >
                <Pencil className="h-4 w-4" />
                Редактировать
              </Button>
            ) : null}
            {sheetLifecycleButton}
          </div>
        </Modal>
        {modals}
      </>
    );
  }

  if (variant === "toolbar") {
    const editButton = canEdit ? (
      <Button
        type="button"
        className={cn(
          toolbarBtnClass,
          "bg-black/10 text-foreground hover:bg-black/16 dark:bg-white/14 dark:text-white dark:hover:bg-white/22",
        )}
        onClick={openEdit}
      >
        <Pencil className="h-4 w-4" />
        Редактировать
      </Button>
    ) : null;

    const lifecycleButton = isArchived ? (
      <Button
        type="button"
        className={cn(
          toolbarBtnClass,
          "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:hover:bg-emerald-400/25",
        )}
        onClick={openUnarchive}
      >
        <ArchiveRestore className="h-4 w-4" />
        Разархивировать
      </Button>
    ) : canDelete ? (
      <Button
        type="button"
        variant="destructive"
        className={cn(toolbarBtnClass, "!border-0")}
        onClick={openDelete}
      >
        <Trash2 className="h-4 w-4" />
        Удалить
      </Button>
    ) : canCancel ? (
      <Button
        type="button"
        variant="destructive"
        className={cn(toolbarBtnClass, "!border-0")}
        onClick={openCancel}
      >
        <Ban className="h-4 w-4" />
        Отменить
      </Button>
    ) : canArchive ? (
      <Button
        type="button"
        className={cn(
          toolbarBtnClass,
          "bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/25",
        )}
        onClick={openArchive}
      >
        <Archive className="h-4 w-4" />
        Архивировать
      </Button>
    ) : null;

    return (
      <>
        {editButton}
        {lifecycleButton}
        {modals}
      </>
    );
  }

  const editButton = canEdit ? (
    <Button
      type="button"
      variant="ghost"
      className="justify-start gap-2"
      onClick={openEdit}
    >
      <Pencil className="h-4 w-4" />
      Редактировать
    </Button>
  ) : null;

  const lifecycleButton = isArchived ? (
    <Button
      type="button"
      variant="ghost"
      className="justify-start gap-2 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
      onClick={openUnarchive}
    >
      <ArchiveRestore className="h-4 w-4" />
      Разархивировать
    </Button>
  ) : canDelete ? (
    <Button
      type="button"
      variant="ghost"
      className="justify-start gap-2 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
      onClick={openDelete}
    >
      <Trash2 className="h-4 w-4" />
      Удалить
    </Button>
  ) : canCancel ? (
    <Button
      type="button"
      variant="ghost"
      className="justify-start gap-2 text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
      onClick={openCancel}
    >
      <Ban className="h-4 w-4" />
      Отменить
    </Button>
  ) : canArchive ? (
    <Button
      type="button"
      variant="ghost"
      className="justify-start gap-2 text-amber-600 hover:bg-amber-50 hover:text-amber-700 dark:text-amber-400 dark:hover:bg-amber-950/40 dark:hover:text-amber-300"
      onClick={openArchive}
    >
      <Archive className="h-4 w-4" />
      Архивировать
    </Button>
  ) : null;

  const popoverItems = (
    <div className="flex flex-col gap-1">
      {editButton}
      {lifecycleButton}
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
              {canEdit ? (
                <Button
                  type="button"
                  className="h-11 w-full !border-0 bg-black/10 text-foreground shadow-none hover:bg-black/16 dark:bg-white/14 dark:text-white dark:hover:bg-white/22"
                  onClick={openEdit}
                >
                  <Pencil className="h-4 w-4" />
                  Редактировать
                </Button>
              ) : null}
              {sheetLifecycleButton}
            </div>
          </Modal>
        </>
      )}
      {modals}
    </>
  );
}
