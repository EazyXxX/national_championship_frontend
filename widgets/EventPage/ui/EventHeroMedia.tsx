"use client";

import type { ReactNode } from "react";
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
      <div className="relative w-full overflow-hidden bg-neutral-900">
        <img
          src={src}
          alt={alt}
          className="h-auto w-full"
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={onError}
        />
        {children}
      </div>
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
