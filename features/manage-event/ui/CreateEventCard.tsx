"use client";

import { useState } from "react";
import { Card } from "@/shared/ui/card";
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
};

export function CreateEventCard({ onCreated }: CreateEventCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div className={EVENT_CARD_SIZE_CLASS}>
        <Card
          className={`${EVENT_CARD_SHELL_CLASS} cursor-pointer`}
          onClick={() => setIsModalOpen(true)}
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

      <CreateEventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={onCreated}
      />
    </>
  );
}
