"use client";

import type { ReactNode } from "react";
import { MediaFrame } from "@/shared/ui/media-frame";
import { ContainFill } from "@/shared/ui/contain-fill";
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
  const { isPortrait, onLoad } = useIsPortrait(src);

  if (isPortrait === false) {
    return (
      <MediaFrame className="w-full">
        <img
          src={src}
          alt={alt}
          className="h-auto w-full"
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
