"use client";

import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

const SHOW_AFTER_PX = 400;

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      // Hidden while any sheet/modal is open — otherwise the button shows up
      // above the sheet (keyboard/scroll handling moves the page offset).
      if (document.querySelector('[data-slot="dialog-content"]')) {
        setVisible(false);
        return;
      }
      setVisible(window.scrollY > SHOW_AFTER_PX);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  if (!visible) return null;

  return (
    <Button
      type="button"
      size="icon"
      variant="outline"
      className={cn(
        "fixed z-40 size-11 rounded-full border-foreground/15 bg-[var(--event-page-surface)] shadow-md",
        "right-[max(1.25rem,env(safe-area-inset-right))]",
        "bottom-[max(1.25rem,env(safe-area-inset-bottom))]",
      )}
      aria-label="Наверх"
      onClick={() => {
        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        window.scrollTo({
          top: 0,
          behavior: reduceMotion ? "auto" : "smooth",
        });
      }}
    >
      <ChevronUp className="h-5 w-5" />
    </Button>
  );
}
