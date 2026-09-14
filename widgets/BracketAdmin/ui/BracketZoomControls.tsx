"use client";

import type { LucideIcon } from "lucide-react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";

type BracketZoomControlsProps = {
  zoom: number;
  onZoomBy: (delta: number) => void;
  onFit: () => void;
  /** Иконка кнопки «показать всё» — разная подпись/иконка у общей сетки и
   *  сетки одной категории, остальная разметка панели общая. */
  fitIcon: LucideIcon;
  fitLabel: string;
  /** 'floating' — плавающая панель поверх модалки (низ по центру, для
   *  fullscreen-режимов на любом устройстве), 'bar' — статичная панель в
   *  потоке страницы (инлайн-режим общей сетки на десктопе). */
  variant?: "floating" | "bar";
};

/**
 * Панель зума турнирной сетки: общая для BracketOverview (общая сетка) и
 * BracketFullscreen (сетка одной категории) — раньше дублировалась в обоих
 * местах и правки в одной не попадали в другую (например, панель на
 * десктопе была скрыта только в одном из двух мест).
 */
export function BracketZoomControls({
  zoom,
  onZoomBy,
  onFit,
  fitIcon: FitIcon,
  fitLabel,
  variant = "floating",
}: BracketZoomControlsProps) {
  return (
    <div
      className={
        variant === "floating"
          ? "absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-border bg-background/95 p-1 shadow-lg backdrop-blur"
          : "flex shrink-0 items-center justify-center gap-0.5 border-t border-border bg-background/95 p-1"
      }
      style={
        variant === "floating"
          ? { bottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))" }
          : undefined
      }
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label="Уменьшить масштаб"
        onClick={() => onZoomBy(-0.25)}
      >
        <Minus className="h-3.5 w-3.5" />
      </Button>
      <span className="min-w-11 text-center text-xs font-medium tabular-nums text-muted-foreground">
        {Math.round(zoom * 100)}%
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label={fitLabel}
        title={fitLabel}
        onClick={onFit}
      >
        <FitIcon className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label="Увеличить масштаб"
        onClick={() => onZoomBy(0.25)}
      >
        <Plus className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
