"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useEffect } from "react";

type EventImageLightboxProps = {
  images: string[];
  index: number;
  alt: string;
  onClose: () => void;
  onIndexChange: (index: number) => void;
};

export function EventImageLightbox({
  images,
  index,
  alt,
  onClose,
  onIndexChange,
}: EventImageLightboxProps) {
  const hasMultiple = images.length > 1;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (!hasMultiple) return;
      if (event.key === "ArrowLeft") {
        onIndexChange(index === 0 ? images.length - 1 : index - 1);
      }
      if (event.key === "ArrowRight") {
        onIndexChange(index === images.length - 1 ? 0 : index + 1);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [hasMultiple, images.length, index, onClose, onIndexChange]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-black"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
        className="absolute top-4 right-4 z-[100] cursor-pointer rounded-full bg-white/15 p-2 text-white transition-colors hover:bg-white/25"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="relative flex h-full w-full items-center justify-center p-4 sm:p-10">
        {hasMultiple ? (
          <>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onIndexChange(index === 0 ? images.length - 1 : index - 1);
              }}
              className="absolute top-1/2 left-3 z-10 -translate-y-1/2 cursor-pointer rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/25 sm:left-6"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onIndexChange(index === images.length - 1 ? 0 : index + 1);
              }}
              className="absolute top-1/2 right-3 z-10 -translate-y-1/2 cursor-pointer rounded-full bg-white/15 p-3 text-white transition-colors hover:bg-white/25 sm:right-6"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        ) : null}

        <div className="relative h-[90vh] w-[90vw]">
          <Image
            src={images[index]}
            alt={alt}
            fill
            quality={90}
            sizes="90vw"
            className="object-contain"
            priority
            onClick={(event) => event.stopPropagation()}
          />
        </div>

        {hasMultiple ? (
          <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 space-x-2">
            {images.map((_, imageIndex) => (
              <button
                type="button"
                key={imageIndex}
                onClick={(event) => {
                  event.stopPropagation();
                  onIndexChange(imageIndex);
                }}
                className={`h-2.5 w-2.5 cursor-pointer rounded-full transition-colors ${
                  imageIndex === index
                    ? "bg-white"
                    : "bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
