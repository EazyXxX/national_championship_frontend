"use client";

import type { ReactNode } from "react";
import { MediaFrame } from "@/shared/ui/media-frame";
import { ContainFill } from "@/shared/ui/contain-fill";
import { getImageMetrics } from "@/shared/lib/media/imageMetrics";
import { useIsPortrait } from "@/shared/lib/media/useIsPortrait";

type EventHeroMediaProps = {
  src: string;
  alt: string;
  priority?: boolean;
  onError?: () => void;
  children?: ReactNode;
};

export function EventHeroMedia({
  src,
  alt,
  priority,
  onError,
  children,
}: EventHeroMediaProps) {
  const metrics = getImageMetrics(src);
  const { isPortrait, onLoad } = useIsPortrait(src);

  if (isPortrait === false) {
    return (
      <MediaFrame
        className="w-full"
        style={
          metrics
            ? { aspectRatio: `${metrics.width} / ${metrics.height}` }
            : undefined
        }
      >
        <img
          src={src}
          alt={alt}
          className={metrics ? "block h-full w-full" : "h-auto w-full"}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={onError}
        />
        {children}
      </MediaFrame>
    );
  }

  return (
    <ContainFill
      src={src}
      alt={alt}
      className="aspect-[16/9] w-full"
      priority={priority}
      onLoad={onLoad}
      onError={onError}
    >
      {children}
    </ContainFill>
  );
}
