"use client";

import Image from "next/image";
import { EVENT_CARD_MEDIA_FRAME_CLASS } from "./eventCardStyles";

type EventCardCoverProps = {
  src: string;
  alt: string;
  priority?: boolean;
  onError?: () => void;
};

export function EventCardCover({
  src,
  alt,
  priority,
  onError,
}: EventCardCoverProps) {
  return (
    <div className={EVENT_CARD_MEDIA_FRAME_CLASS}>
      <Image
        src={src}
        alt={alt}
        fill
        quality={90}
        sizes="(max-width: 640px) 100vw, 288px"
        className="object-cover"
        priority={priority}
        onError={onError}
      />
    </div>
  );
}
