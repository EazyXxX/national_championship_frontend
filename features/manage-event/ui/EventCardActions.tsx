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
import { eventStageLock, type EventDto } from "@/entities/event";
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
  /**
   * Событие изменили. Правка карточки приходит с итоговым событием (кэш уже
   * обновлён ответом PATCH), удаление/архивация — без аргумента: этим экранам
   * нужно перезапросить данные самостоятельно.
   */
  onChanged?: (updated?: EventDto) => void | Promise<unknown>;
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

const sheetBtnClass = "h-11 w-full !border-0 shadow-none";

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
      variant="outline"
      className={cn(
        sheetBtnClass,
        "!border border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300",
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
      variant="outline"
      className={cn(
        sheetBtnClass,
        "!border border-[var(--muted-red)] text-[var(--muted-red)] hover:bg-red-50 hover:text-red-800 dark:text-red-300 dark:hover:bg-red-950/30",
      )}
      onClick={openCancel}
    >
      <Ban className="h-4 w-4" />
      Отменить
    </Button>
  ) : canArchive ? (
    <Button
      type="button"
      variant="outline"
      className={cn(
        sheetBtnClass,
        "border-amber-600 text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:text-amber-400 dark:hover:bg-amber-950/40 dark:hover:text-amber-300",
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

      {/*
        Ключ — только идентификатор карточки. Ключ, собранный из данных
        события (imageUrl/updatedAt), пересоздавал открытую модалку на каждом
        обновлении этих данных: форма и список картинок сбрасывались посреди
        сохранения, и пользователь видел «перезагрузку» окна.
      */}
      <EditEventModal
        key={event.id}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        eventId={event.id}
        initialData={toEventEditInitialData(event)}
        onSuccess={onChanged}
      />
    </>
  );

  const sheetInlineEdit = canEdit ? (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full"
      onClick={openEdit}
    >
      <Pencil className="h-4 w-4" />
      Редактировать
    </Button>
  ) : null;

  const sheetInlineUnarchive = isArchived ? (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
      onClick={openUnarchive}
    >
      <ArchiveRestore className="h-4 w-4" />
      Разархивировать
    </Button>
  ) : null;

  const sheetInlineDelete = canDelete ? (
    <Button
      type="button"
      variant="destructive"
      className="h-11 w-full border-0 shadow-none"
      onClick={openDelete}
    >
      <Trash2 className="h-4 w-4" />
      Удалить
    </Button>
  ) : null;

  const sheetInlineArchive = canArchive ? (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full border-amber-600 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
      onClick={openArchive}
    >
      <Archive className="h-4 w-4" />
      Архивировать
    </Button>
  ) : null;

  const sheetInlineCancel = canCancel ? (
    <Button
      type="button"
      variant="outline"
      className="h-11 w-full gap-1.5 border-[var(--muted-red)] text-[var(--muted-red)] hover:bg-red-50 hover:text-red-800 dark:text-red-300 dark:hover:bg-red-950/30"
      onClick={openCancel}
    >
      <Ban className="h-4 w-4" />
      Отменить
    </Button>
  ) : null;

  const manageableActionsCount = [
    canEdit,
    canDelete,
    canCancel,
    isArchived || canArchive,
  ].filter(Boolean).length;

  if (variant === "sheet") {
    return (
      <>
        <div className="flex w-full flex-col items-stretch gap-2">
          {adminHref ? (
            <Button
              asChild
              className="h-11 min-w-0 w-full bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
            >
              <Link href={adminHref}>
                <Scale className="h-4 w-4" />
                {adminLabel}
              </Link>
            </Button>
          ) : null}
          {adminHref ? (
            manageableActionsCount === 1 ? (
              canEdit ? (
                sheetInlineEdit
              ) : canDelete ? (
                sheetInlineDelete
              ) : canCancel ? (
                sheetInlineCancel
              ) : canArchive ? (
                sheetInlineArchive
              ) : (
                sheetInlineUnarchive
              )
            ) : manageableActionsCount > 1 ? (
              <Button
                type="button"
                className="h-11 w-full !border-0 bg-black/10 text-foreground shadow-none hover:bg-black/16 dark:bg-white/14 dark:text-white dark:hover:bg-white/22"
                onClick={() => setIsMenuOpen(true)}
              >
                Ещё действия
              </Button>
            ) : null
          ) : (
            <>
              {sheetInlineEdit}
              {sheetInlineUnarchive}
              {sheetInlineDelete}
              {sheetInlineCancel}
              {sheetInlineArchive}
            </>
          )}
        </div>
        <Modal
          open={isMenuOpen}
          onOpenChange={setIsMenuOpen}
          title="Действия с событием"
          headerClassName="max-sm:pb-2 max-sm:[&_[data-slot=dialog-title]]:text-base"
          contentClassName="max-sm:pt-1"
        >
          <div className="flex flex-col gap-2">
            {canEdit ? (
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full"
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
        variant="outline"
        className="h-11 w-full sm:h-8 sm:w-auto"
        onClick={openEdit}
      >
        <Pencil className="h-4 w-4" />
        Редактировать
      </Button>
    ) : null;

    const lifecycleButton = isArchived ? (
      <Button
        type="button"
        variant="outline"
        className={cn(
          toolbarBtnClass,
          "border border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300",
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
        variant="outline"
        className={cn(
          toolbarBtnClass,
          "border border-[var(--muted-red)] text-[var(--muted-red)] hover:bg-red-50 hover:text-red-800 dark:text-red-300 dark:hover:bg-red-950/30",
        )}
        onClick={openCancel}
      >
        <Ban className="h-4 w-4" />
        Отменить
      </Button>
    ) : canArchive ? (
      <Button
        type="button"
        variant="outline"
        className={cn(
          toolbarBtnClass,
          "border border-amber-600 text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:text-amber-400 dark:hover:bg-amber-950/40 dark:hover:text-amber-300",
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
      variant="outline"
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
      variant="outline"
      className="justify-start gap-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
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
      variant="outline"
      className="justify-start gap-2 border-[var(--muted-red)] text-[var(--muted-red)] hover:bg-red-50 hover:text-red-800 dark:text-red-300 dark:hover:bg-red-950/30"
      onClick={openCancel}
    >
      <Ban className="h-4 w-4" />
      Отменить
    </Button>
  ) : canArchive ? (
    <Button
      type="button"
      variant="outline"
      className="justify-start gap-2 border-amber-600 text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:text-amber-400 dark:hover:bg-amber-950/40 dark:hover:text-amber-300"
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
                  variant="outline"
                  className="h-11 w-full"
                  onClick={openEdit}
                >
                  <Pencil className="h-4 w-4" />
                  Редактировать
                </Button>
              ) : null}
              {sheetInlineUnarchive}
              {sheetInlineDelete}
              {sheetInlineCancel}
              {sheetInlineArchive}
            </div>
          </Modal>
        </>
      )}
      {modals}
    </>
  );
}
