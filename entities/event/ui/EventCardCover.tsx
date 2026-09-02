"use client";

import Image from "next/image";
import { rememberImageMetrics } from "@/shared/lib/media/imageMetrics";
import { MediaFrame } from "@/shared/ui/media-frame";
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
    <MediaFrame className={EVENT_CARD_MEDIA_FRAME_CLASS}>
      <Image
        src={src}
        alt={alt}
        fill
        quality={90}
        sizes="(max-width: 640px) 100vw, 288px"
        className="object-cover"
        priority={priority}
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget;
          rememberImageMetrics(src, naturalWidth, naturalHeight);
        }}
        onError={onError}
      />
    </MediaFrame>
  );
}
