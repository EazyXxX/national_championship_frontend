"use client";

import { useState } from "react";
import { Card } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Plus } from "lucide-react";
import {
  EVENT_CARD_BODY_CLASS,
  EVENT_CARD_MEDIA_FRAME_CLASS,
  EVENT_CARD_META_CLASS,
  EVENT_CARD_SHELL_CLASS,
  EVENT_CARD_SIZE_CLASS,
  EVENT_CARD_TITLE_CLASS,
} from "@/entities/event";
import { MediaFrame } from "@/shared/ui/media-frame";
import { CreateEventModal } from "./CreateEventModal";

type CreateEventCardProps = {
  onCreated?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

function useCreateEventOpen(
  open: boolean | undefined,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  return { isOpen, setOpen, isControlled };
}

export function CreateEventToolbarButton({
  onClick,
  className = "",
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <div className={`shrink-0 ${className}`.trim()}>
      <Button
        type="button"
        className="h-9 bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)] dark:text-white"
        onClick={onClick}
      >
        <Plus className="h-4 w-4" />
        Создать событие
      </Button>
    </div>
  );
}

export function CreateEventCard({
  onCreated,
  open,
  onOpenChange,
}: CreateEventCardProps) {
  const { isOpen, setOpen, isControlled } = useCreateEventOpen(
    open,
    onOpenChange,
  );

  return (
    <>
      <div className="col-span-full mb-1 sm:hidden">
        <Button
          type="button"
          className="h-11 w-full bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)] dark:text-white"
          onClick={() => setOpen(true)}
        >
          <Plus className="h-4 w-4" />
          Создать событие
        </Button>
      </div>

      <div className={`${EVENT_CARD_SIZE_CLASS} hidden lg:block`}>
        <Card
          className={`${EVENT_CARD_SHELL_CLASS} cursor-pointer`}
          onClick={() => setOpen(true)}
        >
          <div className="flex min-h-0 flex-1 flex-col p-2.5">
            <MediaFrame
              className={`${EVENT_CARD_MEDIA_FRAME_CLASS} flex items-center justify-center bg-black/5 dark:bg-white/5`}
            >
              <Plus className="h-16 w-16 text-muted-foreground" />
            </MediaFrame>
            <div className={EVENT_CARD_BODY_CLASS}>
              <h3 className={EVENT_CARD_TITLE_CLASS}>Создать событие</h3>
              <p className={EVENT_CARD_META_CLASS}>
                Добавьте новое событие к остальным
              </p>
            </div>
          </div>
        </Card>
      </div>

      {!isControlled ? (
        <CreateEventModal
          isOpen={isOpen}
          onClose={() => setOpen(false)}
          onSuccess={onCreated}
        />
      ) : null}
    </>
  );
}
