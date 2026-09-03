"use client";

import type { MouseEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export const MEDIA_NAV_BUTTON_CLASS =
  "absolute top-1/2 z-10 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-black/30 text-white/85 shadow-none backdrop-blur-[2px] transition-[background-color,color,opacity] duration-200 hover:bg-black/45 hover:text-white focus-visible:outline-none sm:size-10";

type MediaNavButtonProps = {
  direction: "prev" | "next";
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
};

export function MediaNavButton({
  direction,
  onClick,
  className,
}: MediaNavButtonProps) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      aria-label={
        direction === "prev"
          ? "Предыдущее изображение"
          : "Следующее изображение"
      }
      onClick={onClick}
      className={cn(
        MEDIA_NAV_BUTTON_CLASS,
        direction === "prev" ? "left-1.5 sm:left-2" : "right-1.5 sm:right-2",
        className,
      )}
    >
      <Icon className="size-5 sm:size-6" strokeWidth={1.75} />
    </button>
  );
}
