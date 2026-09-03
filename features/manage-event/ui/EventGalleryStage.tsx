"use client";

import { GalleryContainFrame } from "@/shared/ui/gallery-contain-frame";

type EventGalleryStageProps = {
  src: string;
  alt: string;
  hasError?: boolean;
  errorMessage?: string;
  onError?: () => void;
  children?: React.ReactNode;
};

export function EventGalleryStage({
  src,
  alt,
  hasError,
  errorMessage,
  onError,
  children,
}: EventGalleryStageProps) {
  return (
    <GalleryContainFrame
      src={src}
      alt={alt}
      className="h-64 rounded-lg bg-black/5 !aspect-auto dark:bg-white/5 sm:h-80"
      onError={onError}
    >
      {hasError ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
          <span className="text-sm font-medium text-white">
            {errorMessage || "Ошибка загрузки изображения"}
          </span>
        </div>
      ) : null}
      {children}
    </GalleryContainFrame>
  );
}
