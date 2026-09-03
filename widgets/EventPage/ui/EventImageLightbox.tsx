"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useEffect } from "react";
import { cn } from "@/shared/lib/utils";
import {
  CROSSFADE_CLASS,
  useCrossfadeSrc,
} from "@/shared/hooks/useCrossfadeSrc";
import { useSwipeGallery } from "@/shared/hooks/useSwipeGallery";
import { MediaNavButton } from "@/shared/ui/media-nav-button";
import {
  MEDIA_CONTROL_CLASS,
  MEDIA_DOT_ACTIVE_CLASS,
  MEDIA_DOT_IDLE_CLASS,
} from "@/shared/ui/media-frame";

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
  const currentSrc = images[index] ?? "";
  const fade = useCrossfadeSrc(currentSrc);
  const swipe = useSwipeGallery({
    enabled: hasMultiple,
    onPrev: () => onIndexChange(index === 0 ? images.length - 1 : index - 1),
    onNext: () =>
      onIndexChange(index === images.length - 1 ? 0 : index + 1),
  });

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
      onClickCapture={swipe.onClickCapture}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
        className={`absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-[100] cursor-pointer p-3 ${MEDIA_CONTROL_CLASS}`}
      >
        <X className="h-5 w-5" />
      </button>

      <div
        className="relative flex h-dvh w-full touch-pan-y items-center justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(3.5rem,calc(env(safe-area-inset-top)+2.75rem))] sm:p-10"
        onPointerDown={swipe.onPointerDown}
        onClickCapture={swipe.onClickCapture}
      >
        {hasMultiple ? (
          <>
            <MediaNavButton
              direction="prev"
              className="left-[max(0.5rem,env(safe-area-inset-left))] sm:left-6"
              onClick={(event) => {
                event.stopPropagation();
                onIndexChange(index === 0 ? images.length - 1 : index - 1);
              }}
            />
            <MediaNavButton
              direction="next"
              className="right-[max(0.5rem,env(safe-area-inset-right))] sm:right-6"
              onClick={(event) => {
                event.stopPropagation();
                onIndexChange(index === images.length - 1 ? 0 : index + 1);
              }}
            />
          </>
        ) : null}

        <div className="relative h-full w-full">
          <Image
            src={fade.base}
            alt={alt}
            fill
            quality={90}
            sizes="100vw"
            className={cn(
              "object-contain",
              fade.incoming && CROSSFADE_CLASS,
              fade.showIncoming ? "opacity-0" : "opacity-100",
            )}
            priority
            onClick={(event) => event.stopPropagation()}
          />
          {fade.incoming ? (
            <Image
              src={fade.incoming}
              alt=""
              fill
              quality={90}
              sizes="100vw"
              className={cn(
                "object-contain",
                CROSSFADE_CLASS,
                fade.showIncoming ? "opacity-100" : "opacity-0",
              )}
              priority
              onLoad={fade.onIncomingReady}
              onClick={(event) => event.stopPropagation()}
            />
          ) : null}
        </div>

        {hasMultiple ? (
          <div className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-10 flex -translate-x-1/2 space-x-2">
            {images.map((_, imageIndex) => (
              <button
                type="button"
                key={imageIndex}
                onClick={(event) => {
                  event.stopPropagation();
                  onIndexChange(imageIndex);
                }}
                className={`h-2.5 w-2.5 cursor-pointer ${
                  imageIndex === index
                    ? MEDIA_DOT_ACTIVE_CLASS
                    : MEDIA_DOT_IDLE_CLASS
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
