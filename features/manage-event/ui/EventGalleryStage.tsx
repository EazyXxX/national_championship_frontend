"use client";

import { MediaFrame } from "@/shared/ui/media-frame";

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
    <MediaFrame className="h-64 w-full rounded-lg bg-black/5 dark:bg-white/5 sm:h-80">
      <img
        src={src}
        alt={alt}
        className="absolute inset-0 h-full w-full object-contain"
        onError={onError}
      />
      {hasError ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
          <span className="text-sm font-medium text-white">
            {errorMessage || "Ошибка загрузки изображения"}
          </span>
        </div>
      ) : null}
      {children}
    </MediaFrame>
  );
}
