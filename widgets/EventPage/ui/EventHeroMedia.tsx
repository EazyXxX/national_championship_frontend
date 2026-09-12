"use client";

import type { ReactNode } from "react";
import { MediaFrame } from "@/shared/ui/media-frame";
import { ContainFill } from "@/shared/ui/contain-fill";
import { GalleryContainFrame } from "@/shared/ui/gallery-contain-frame";
import { getImageMetrics } from "@/shared/lib/media/imageMetrics";
import { useIsPortrait } from "@/shared/lib/media/useIsPortrait";

type EventHeroMediaProps = {
  src: string;
  alt: string;
  priority?: boolean;
  lockFrame?: boolean;
  className?: string;
  onError?: () => void;
  children?: ReactNode;
};

export function EventHeroMedia({
  src,
  alt,
  priority,
  lockFrame = false,
  className,
  onError,
  children,
}: EventHeroMediaProps) {
  const metrics = getImageMetrics(src);
  const { isPortrait, onLoad } = useIsPortrait(src);

  if (lockFrame) {
    return (
      <GalleryContainFrame
        src={src}
        alt={alt}
        className={className}
        priority={priority}
        onError={onError}
      >
        {children}
      </GalleryContainFrame>
    );
  }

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
        {/* Обычный <img>: вёрстка опирается на собственные размеры
            изображения (aspect-ratio из metrics), недоступные в next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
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
