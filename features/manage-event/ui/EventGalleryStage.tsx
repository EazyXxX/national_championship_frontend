"use client";

import { ContainFill } from "@/shared/ui/contain-fill";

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
    <ContainFill
      src={src}
      alt={alt}
      onError={onError}
      className="h-80 w-full rounded-lg"
      sizes="(max-width: 640px) 100vw, 552px"
    >
      {hasError ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
          <span className="text-sm font-medium text-white">
            {errorMessage || "Ошибка загрузки изображения"}
          </span>
        </div>
      ) : null}
      {children}
    </ContainFill>
  );
}
