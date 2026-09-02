"use client";

import { useState, type SyntheticEvent } from "react";
import { getImageMetrics, rememberImageMetrics } from "./imageMetrics";

export function useIsPortrait(src: string) {
  const [measuredSrc, setMeasuredSrc] = useState(src);
  const [isPortrait, setIsPortrait] = useState<boolean | null>(
    () => getImageMetrics(src)?.isPortrait ?? null,
  );

  if (src !== measuredSrc) {
    setMeasuredSrc(src);
    setIsPortrait(getImageMetrics(src)?.isPortrait ?? null);
  }

  const onLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    rememberImageMetrics(src, naturalWidth, naturalHeight);
    setIsPortrait(naturalHeight > naturalWidth);
  };

  return { isPortrait, onLoad };
}
