"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

import { LayoutGrid, Minus, Plus, X } from "lucide-react";

import {
  BracketVisualization,
  roundStageLabel,
  COMPACT_ROUND_COL_W,
  COMPACT_ROUND_GAP,
} from "@/entities/bracket";
import type { BracketDto, BracketFight } from "@/entities/bracket";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { Button } from "@/shared/ui/button";
import { useBracketViewport } from "../model/use-bracket-viewport";

type BracketOverviewProps = {
  brackets: BracketDto[];
  title: string;
  meta?: string;
  onClose: () => void;
  onFightClick?: (fightId: string) => void;
  /** Highlight fights matching athlete search (case-insensitive). */
  highlightQuery?: string;
  /** Highlight fights on this mat; dim the rest when set. */
  highlightMatId?: string | null;
  /** 'modal' — полноэкранный оверлей (мобильные/планшеты),
   *  'inline' — блок в потоке страницы (десктоп). */
  variant?: 'modal' | 'inline';
};

// Зазор между сетками на полотне и ширина сетки на телефоне.
const COLUMN_GAP = 40;
const MOBILE_CARD_W = 340;

/** Число этапов (раундов) сетки — та же формула, что и в CompactBracket. */
function bracketTotalRounds(
  bracket: Pick<BracketDto, "bracketSize" | "fights">,
): number {
  const maxRound = bracket.fights.reduce(
    (acc: number, f: BracketFight) => Math.max(acc, f.round),
    0,
  );
  return Math.max(maxRound, Math.round(Math.log2(bracket.bracketSize)));
}

/**
 * Строка этапов (раундов) над сеткой. Ширины ячеек совпадают с колонками
 * дерева (ROUND_COL_W) и зазорами между ними (ROUND_GAP), поэтому подписи
 * стоят ровно над своими колонками. При зеркальной вёрстке порядок
 * разворачивается: финал слева, первый раунд справа.
 */
function StageRow({
  totalRounds,
  mirrored,
}: {
  totalRounds: number;
  mirrored: boolean;
}) {
  const rounds = Array.from({ length: totalRounds }, (_, i) => i + 1);
  const ordered = mirrored ? [...rounds].reverse() : rounds;

  return (
    <div className="mb-2 flex items-center" aria-hidden>
      {ordered.map((round, index) => (
        <div key={round} className="flex items-center">
          {index > 0 ? (
            <span
              className="shrink-0"
              style={{ width: COMPACT_ROUND_GAP }}
            />
          ) : null}
          <div
            className="flex shrink-0 items-center justify-center rounded-md bg-muted/60 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
            style={{ width: COMPACT_ROUND_COL_W }}
          >
            {roundStageLabel(round, totalRounds)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BracketOverview({
  brackets,
  title,
  meta,
  onClose,
  onFightClick,
  highlightQuery = '',
  highlightMatId = null,
  variant = 'modal',
}: BracketOverviewProps) {
  const isModal = variant === 'modal';
  const rootRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const viewRef = useRef<HTMLDivElement>(null);
  const holderRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  // Планшеты и телефоны — до 1024px включительно.
  const isMobile = useMediaQuery("(max-width: 1024px)");

  const { zoom, zoomRef, applyZoomDom, zoomBy, fit, reveal } = useBracketViewport({
    rootRef,
    viewRef,
    holderRef,
    innerRef,
    // Общая сетка шире и «широкая» — вписываем её целиком (contain).
    fitMode: 'contain',
    // Нативный fullscreen — только в модальном режиме.
    nativeFullscreen: isModal,
    onClose,
  });

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    onClose();
  }, [onClose]);

  // Блокировка скролла страницы (без компенсации скроллбара — оверлей fixed).
  useLayoutEffect(() => {
    if (!isModal) return;
    const { body } = document;
    const prev = body.style.overflow;
    body.style.overflow = "hidden";
    return () => {
      body.style.overflow = prev;
    };
  }, [isModal]);

  // Полотно скрыто до первого корректного вписывания (invisible). Если
  // полотно перемонтируется (смена состава сеток), снимаем класс и
  // пересчитываем масштаб — иначе оно осталось бы скрытым.
  useLayoutEffect(() => {
    reveal();
    fit();
    applyZoomDom(zoomRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brackets]);

  return (
    <div
      ref={rootRef}
      className={
        isModal
          ? "fixed inset-0 z-50 flex flex-col bg-background"
          : "flex flex-col overflow-hidden rounded-xl border-border bg-background"
      }
      role={isModal ? "dialog" : undefined}
      aria-modal={isModal ? true : undefined}
      aria-label={title}
      style={
        isModal
          ? { visibility: "visible", transform: "translateZ(0)" }
          : undefined
      }
    >
      <header
        className="flex shrink-0 flex-col gap-2 border-b border-border px-3 py-2 md:px-4"
        style={{
          paddingTop: isModal
            ? "max(0.5rem, env(safe-area-inset-top, 0px))"
            : undefined,
        }}
      >
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold leading-tight md:text-base">
              {title}
            </h2>
            {meta ? (
              <p className="truncate text-xs text-muted-foreground">{meta}</p>
            ) : null}
          </div>
          {isModal ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 gap-1.5"
              onClick={close}
            >
              <X className="h-3.5 w-3.5" />
              Закрыть
            </Button>
          ) : null}
        </div>
      </header>

      <div
        ref={viewRef}
        className={
          isModal
            ? "min-h-0 flex-1 select-none overflow-auto overscroll-contain bg-background p-3 pb-16 [touch-action:none] md:p-4 md:pb-4"
            : "h-[70vh] min-h-0 select-none overflow-auto overscroll-contain bg-background p-4 [touch-action:none]"
        }
        style={{
          paddingBottom: isModal
            ? isMobile
              ? "calc(4rem + max(0.5rem, env(safe-area-inset-bottom, 0px)))"
              : undefined
            : undefined,
        }}
      >
        {/* Полотно скрыто до первого корректного вписывания (invisible) —
            иначе первый кадр показывал сетку в 100% и она «прыгала» до
            вписанного масштаба. reveal снимает класс после fit. */}
        <div ref={holderRef} className="invisible">
          {/*
            Полотно: сетки кладутся в ряд как независимые карточки шириной
            ПО СОДЕРЖИМОМУ (shrink-0, w-max). Раньше здесь был grid с
            minmax(0,1fr) и фиксированной ширинойчейки — после перехода
            BracketVisualization на фиксированные колонки контент стал шире
            ячейки и соседние сетки накладывались друг на друга. Теперь каждая
            сетка в своей колонке, ячейки не сжимаются и не перекрываются.
            Весь холст масштабируется одним transform: scale (зум/пан).
          */}
          <div
            ref={innerRef}
            className="flex w-max items-start"
            style={{
              gap: `${COLUMN_GAP}px`,
              transformOrigin: "top left",
            }}
          >
            {brackets.map((bracket, index) => {
              const label = `${bracket.weightCategory.discipline.displayName} · ${bracket.weightCategory.ageGroup.name} · ${bracket.weightCategory.label} кг`;
              // Зеркальная вёрстка: правая половина сеток отражается, чтобы
              // финалы всех сеток сходились к центру общей композиции.
              const mirrored = brackets.length > 1 && index >= brackets.length / 2;
              const totalRounds = bracketTotalRounds(bracket);

              return (
                <section
                  key={bracket.id}
                  className="flex w-max shrink-0 flex-col"
                >
                  {/* 1. Категория */}
                  <h3
                    className="mb-1 truncate text-sm font-semibold"
                    style={isMobile ? { maxWidth: MOBILE_CARD_W } : undefined}
                    title={label}
                  >
                    {label}
                  </h3>
                  {/* 2. Этапы (раунды), выровнены по колонкам сетки */}
                  <StageRow totalRounds={totalRounds} mirrored={mirrored} />
                  {/* 3. Сетка */}
                  <BracketVisualization
                    bracket={bracket}
                    highlightQuery={highlightQuery}
                    highlightMatId={highlightMatId}
                    onFightClick={isMobile ? undefined : onFightClick}
                    showRoundHeaders={false}
                    mirrored={mirrored}
                  />
                </section>
              );
            })}
          </div>
        </div>
      </div>

      {isMobile || !isModal ? (
        <div
          className={
            isModal
              ? "absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-full border-border bg-background/95 p-1 shadow-lg backdrop-blur"
              : "flex shrink-0 items-center justify-center gap-0.5 border-t border-border bg-background/95 p-1"
          }
          style={
            isModal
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
            onClick={() => zoomBy(-0.25)}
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
            aria-label="Показать всё"
            title="Показать всё"
            onClick={() => fit()}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Увеличить масштаб"
            onClick={() => zoomBy(0.25)}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
