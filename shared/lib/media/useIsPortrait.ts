"use client";

import { useState, type SyntheticEvent } from "react";

export function useIsPortrait(src: string) {
  const [measuredSrc, setMeasuredSrc] = useState(src);
  const [isPortrait, setIsPortrait] = useState<boolean | null>(null);

  if (src !== measuredSrc) {
    setMeasuredSrc(src);
    setIsPortrait(null);
  }

  const onLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    setIsPortrait(naturalHeight > naturalWidth);
  };

  return { isPortrait, onLoad };
}
