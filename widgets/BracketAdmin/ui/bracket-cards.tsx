"use client";

import { ChevronDown, Maximize2, Printer, Trophy, Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { BracketVisualization, bracketProgress } from "@/entities/bracket";
import type { BracketDto } from "@/entities/bracket";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { finalWinnerName, bracketProgressMeta } from "../lib/bracket-view";
import type { CategoryOption } from "../lib/bracket-view";

/**
 * Компактная карточка категории для мобильного списка: метка, прогресс или
 * победитель и кнопка «Сетка» (открывает полноэкранный просмотр).
 */
export function BracketSummaryCard({
  bracket,
  category,
  onOpen,
}: {
  bracket: BracketDto;
  category?: CategoryOption;
  onOpen: () => void;
}) {
  const progress = bracketProgress(bracket);
  const winnerFight = bracket.fights.find((fight) => fight.isFinal) ?? null;
  const winner = winnerFight?.winner;
  const winnerName = winner
    ? [winner.lastName, winner.firstName, winner.middleName]
        .filter(Boolean)
        .join(" ")
    : null;
  const percent =
    progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  return (
    <section
      id={`bracket-${bracket.id}`}
      className="rounded-lg border bg-card shadow-sm"
    >
      <div className="flex items-center gap-3 px-3 py-3">
        <span className="min-w-0 flex-1">
          {/* Название и победитель — каждый на своей строке: раньше делили
              одну строку пополам и обрезались оба («Adult...», «Иванов...»)
              на узких экранах. */}
          <span className="block truncate text-sm font-semibold leading-snug">
            {category?.shortLabel ?? category?.label ?? "Турнирная сетка"}
          </span>
          <span className="mt-0.5 flex min-w-0 items-center justify-between gap-2">
            {winnerName ? (
              <span className="flex min-w-0 items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <Trophy className="h-3 w-3 shrink-0" aria-hidden />
                <span className="truncate">{winnerName}</span>
              </span>
            ) : (
              <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                {progress.completed}/{progress.total}
              </span>
            )}
          </span>
          <span className="mt-1.5 flex items-center gap-2">
            <span className="h-1 min-w-8 flex-1 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full rounded-full bg-emerald-500"
                style={{ width: `${percent}%` }}
              />
            </span>
            {progress.live > 0 ? (
              <span className="shrink-0 text-[11px] font-medium text-sky-700 dark:text-sky-300 tabular-nums">
                идут: {progress.live}
              </span>
            ) : null}
          </span>
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
          aria-label="Открыть сетку в полном виде"
          onClick={onOpen}
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Сетка
        </Button>
      </div>
    </section>
  );
}

/**
 * Развёрнутая карточка сетки для десктопа: сворачиваемый заголовок, полный
 * экран, печать и само дерево (BracketVisualization).
 */
export function BracketListCard({
  bracket,
  categoryLabel,
  collapsed,
  onToggleCollapsed,
  onOpenFullscreen,
  onPrint,
  printing,
  highlightQuery,
  highlightMatId,
  onFightClick,
}: {
  bracket: BracketDto;
  categoryLabel: string;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onOpenFullscreen: () => void;
  onPrint: (title: string, meta: string) => void;
  printing: boolean;
  highlightQuery: string;
  highlightMatId: string | null;
  onFightClick: (fightId: string) => void;
}) {
  const progress = bracketProgress(bracket);
  const allDone = progress.total > 0 && progress.completed === progress.total;
  const winnerName = allDone ? finalWinnerName(bracket) : null;
  const progressMeta = bracketProgressMeta(bracket);
  const printMeta =
    allDone && winnerName
      ? `Победитель: ${winnerName} · ${progressMeta}`
      : progressMeta;

  return (
    <Card id={`bracket-${bracket.id}`} className="gap-0 py-0 shadow-sm">
      <CardContent className="p-4 sm:p-6">
        <div className="mb-4 flex min-w-0 items-start gap-3">
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            title={collapsed ? "Развернуть сетку" : "Свернуть сетку"}
            className="-m-1.5 flex min-w-0 flex-1 items-baseline gap-2 rounded-md p-1.5 text-left transition-colors hover:bg-muted/60"
          >
            {/* Явная иконка-шеврон вместо ASCII ▸/▾: раньше сворачиваемость
                заголовка была почти незаметна на десктопе. */}
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 self-center text-muted-foreground transition-transform",
                collapsed && "-rotate-90",
              )}
              aria-hidden
            />
            <span className="min-w-0">
              <span className="block truncate text-xl font-bold tracking-tight">
                {categoryLabel}
              </span>
              {allDone && winnerName ? (
                <span className="inline-flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-300">
                  <Trophy className="h-3.5 w-3.5" aria-hidden />
                  Победитель: {winnerName}
                </span>
              ) : (
                <span className="mt-1 block text-sm text-muted-foreground">
                  {progressMeta}
                </span>
              )}
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={onOpenFullscreen}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Полный экран</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={printing}
              onClick={() => onPrint(categoryLabel, printMeta)}
            >
              {printing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Печать</span>
            </Button>
          </div>
        </div>
        {!collapsed ? (
          <div className="overflow-x-auto">
            <BracketVisualization
              bracket={bracket}
              highlightQuery={highlightQuery}
              highlightMatId={highlightMatId}
              onFightClick={onFightClick}
            />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
