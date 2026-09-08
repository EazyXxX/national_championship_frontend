import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Thin themed scrollbar for overflow containers (Firefox + WebKit). */
export const THIN_SCROLLBAR_CLASS =
  "[scrollbar-width:thin] [scrollbar-color:rgba(0,0,0,0.35)_transparent] dark:[scrollbar-color:rgba(255,255,255,0.35)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black/35 dark:[&::-webkit-scrollbar-thumb]:bg-white/35 [&::-webkit-scrollbar-track]:bg-transparent";

export function thinScroll(...classNames: ClassValue[]): string {
  return twMerge(
    clsx("overscroll-contain", THIN_SCROLLBAR_CLASS, ...classNames),
  );
}
