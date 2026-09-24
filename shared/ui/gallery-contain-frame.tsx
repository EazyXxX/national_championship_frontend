"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { cn } from "@/shared/lib/utils";
import { DEFAULT_IMAGE } from "@/shared/lib/media/imageUrl";
import { MediaFrame } from "@/shared/ui/media-frame";
import {
  CROSSFADE_CLASS,
  useCrossfadeSrc,
} from "@/shared/hooks/useCrossfadeSrc";

type GalleryContainFrameProps = {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  onError?: () => void;
  children?: ReactNode;
};

function ContainLayer({
  src,
  alt,
  visible,
  animate,
  priority,
  onError,
  onReady,
}: {
  src: string;
  alt: string;
  visible: boolean;
  animate?: boolean;
  priority?: boolean;
  onError?: () => void;
  onReady?: () => void;
}) {
  const notified = useRef(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    notified.current = false;
  }, [src]);

  const notifyReady = useCallback(() => {
    if (notified.current) return;
    notified.current = true;
    onReady?.();
  }, [onReady]);

  useLayoutEffect(() => {
    const node = imgRef.current;
    if (node?.complete && node.naturalWidth) notifyReady();
  }, [src, notifyReady]);

  return (
    <div
      className={cn(
        "absolute inset-0",
        animate && CROSSFADE_CLASS,
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      {/* Обычный <img>: нужен доступ к ref/naturalWidth для определения
          готовности (crossfade) и поддержка произвольных src. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={cn(
          "absolute inset-0 h-full w-full",
          src === DEFAULT_IMAGE ? "object-cover" : "object-contain",
        )}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onLoad={notifyReady}
        onError={onError}
      />
    </div>
  );
}

export function GalleryContainFrame({
  src,
  alt,
  className,
  priority,
  onError,
  children,
}: GalleryContainFrameProps) {
  const { base, incoming, showIncoming, onIncomingReady } =
    useCrossfadeSrc(src);

  return (
    <MediaFrame
      className={cn(
        "aspect-[3/2] w-full bg-black/[0.06] dark:bg-white/[0.06]",
        className,
      )}
    >
      <ContainLayer
        src={base}
        alt={alt}
        visible={!showIncoming}
        animate={Boolean(incoming)}
        priority={priority}
        onError={onError}
      />
      {incoming ? (
        <ContainLayer
          src={incoming}
          alt=""
          visible={showIncoming}
          animate
          onError={onError}
          onReady={onIncomingReady}
        />
      ) : null}
      {children}
    </MediaFrame>
  );
}
