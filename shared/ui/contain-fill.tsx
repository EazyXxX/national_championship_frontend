"use client";

import Image from "next/image";
import type { ReactNode, SyntheticEvent } from "react";
import { MediaFrame } from "@/shared/ui/media-frame";

type ContainFillProps = {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  onError?: () => void;
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
  children?: ReactNode;
};

export function ContainFill({
  src,
  alt,
  className,
  priority,
  sizes = "(max-width: 896px) 100vw, 896px",
  onError,
  onLoad,
  children,
}: ContainFillProps) {
  return (
    <MediaFrame className={className}>
      {/* Декоративный размытый фон: обычный <img> нужен, чтобы точно
          повторить next/image без повторной оптимизации. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-35 blur-2xl select-none"
      />
      <Image
        src={src}
        alt={alt}
        fill
        quality={90}
        sizes={sizes}
        className="z-[1] object-contain"
        priority={priority}
        onLoad={onLoad}
        onError={onError}
      />
      {children}
    </MediaFrame>
  );
}
