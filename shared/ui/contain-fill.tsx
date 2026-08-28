"use client";

import Image from "next/image";
import type { ReactNode, SyntheticEvent } from "react";
import { cn } from "@/shared/lib/utils";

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
    <div className={cn("relative overflow-hidden bg-neutral-900", className)}>
      <img
        src={src}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover blur-2xl brightness-50 select-none"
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
    </div>
  );
}
