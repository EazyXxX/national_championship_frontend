"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

import { LayoutGrid, X } from "lucide-react";

import {
  BracketVisualization,
  roundStageLabel,
  COMPACT_ROUND_COL_W,
  COMPACT_ROUND_GAP,
  COMPACT_SLOT_H,
  bracketFirstRoundCount,
} from "@/entities/bracket";
import type { BracketDto, BracketFight } from "@/entities/bracket";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { useBracketViewport } from "../model/use-bracket-viewport";
import { BracketZoomControls } from "./BracketZoomControls";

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
  variant?: "modal" | "inline";
};

// Зазор между сетками на полотне и ширина сетки на телефоне. Часть зазора
// «съедается» отступом перед разделителем (pr-5/pb-5 у секции), поэтому
// сами зазоры уменьшены, чтобы итоговое расстояние не было чрезмерным.
const COLUMN_GAP = 24;
// Зазор между рядами категорий (сетки идут по две в ряд).
const ROW_GAP = 32;
// Число категорий в ряду: пара сеток удобнее читать, чем длинная лента.
const ROW_SIZE = 2;
const MOBILE_CARD_W = 340;

/** Разбивает список сеток на ряды по ROW_SIZE штук. */
function chunkBrackets<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

/** Число этапов (раундов) сетки — та же формула, что и в CompactBracket. */
function bracketTotalRounds(
  bracket: Pick<BracketDto, "bracketSize" | "fights">,
): number {
  const maxRound = bracket.fights.reduce(
    (acc: number, f: BracketFight) => Math.max(acc, f.round),
    0,
  );
  return Math.max(maxRound, Math.ceil(Math.log2(bracket.bracketSize)));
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
            <span className="shrink-0" style={{ width: COMPACT_ROUND_GAP }} />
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
  highlightQuery = "",
  highlightMatId = null,
  variant = "modal",
}: BracketOverviewProps) {
  const isModal = variant === "modal";
  const rootRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const viewRef = useRef<HTMLDivElement>(null);
  const holderRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  // Планшеты и телефоны — до 1024px включительно.
  const isMobile = useMediaQuery("(max-width: 1024px)");
  // Отдельный, более узкий порог: переход на бой по тапу отключаем только
  // на телефонах — на планшетах и десктопе ссылка на карточке должна работать.
  const isPhone = useMediaQuery("(max-width: 767px)");

  const { zoom, zoomRef, applyZoomDom, zoomBy, fit, reveal } =
    useBracketViewport({
      rootRef,
      viewRef,
      holderRef,
      innerRef,
      // Общая сетка шире и «широкая» — вписываем её целиком (contain).
      fitMode: "contain",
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
          <LayoutGrid
            className="h-4 w-4 shrink-0 text-muted-foreground"
            aria-hidden
          />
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
            Полотно: CSS-grid с фиксированным числом колонок (ROW_SIZE).
            Ширина КАЖДОЙ колонки — max-content по всем ячейкам этой колонки
            сразу по всем рядам (родная механика grid), поэтому вторая
            категория во всех рядах начинается строго на одной вертикальной
            линии. Сетки не сжимаются, соседние ряды не перекрываются.
            Весь холст масштабируется одним transform: scale (зум/пан).
          */}
          <div
            ref={innerRef}
            className="grid w-max items-start"
            style={{
              gridTemplateColumns: `repeat(${ROW_SIZE}, max-content)`,
              columnGap: `${COLUMN_GAP}px`,
              rowGap: `${ROW_GAP}px`,
              transformOrigin: "top left",
            }}
          >
            {/* Сетки идут по две в ряд (если категорий больше одной), ряды —
                друг под другом: длинная лента из многих сеток нечитаема. */}
            {chunkBrackets(brackets, ROW_SIZE).flatMap(
              (row, rowIndex, rows) => {
                // Высоту дерева тянем по самой большой сетке в ряду: иначе
                // сетка с меньшим числом боёв в 1-м раунде получается ниже и
                // её финал/раунды «плавают» не на уровне соседней сетки.
                const rowTreeHeight =
                  Math.max(...row.map(bracketFirstRoundCount)) * COMPACT_SLOT_H;
                const isLastRow = rowIndex === rows.length - 1;

                return row.map((bracket, indexInRow) => {
                  const label = `${bracket.weightCategory.discipline.displayName} · ${bracket.weightCategory.ageGroup.name} · ${bracket.weightCategory.label} кг`;
                  // Зеркальная вёрстка внутри ряда: вторая сетка пары
                  // отражается, чтобы финалы обеих сеток сходились к центру.
                  const mirrored = row.length > 1 && indexInRow === 1;
                  const totalRounds = bracketTotalRounds(bracket);

                  return (
                    <section
                      key={bracket.id}
                      className={cn(
                        "flex w-max flex-col",
                        // Еле заметные разделители между категориями вместо
                        // рамки на каждой карточке — так читается легче,
                        // не превращая общую сетку в набор отдельных боксов.
                        row.length > 1 &&
                          indexInRow === 0 &&
                          "border-r border-border/40 pr-5",
                        !isLastRow && "border-b border-border/40 pb-5",
                      )}
                      style={
                        // Первая (незеркальная) сетка пары прижимается к правому
                        // краю своей колонки: её финал — последний раунд в
                        // порядке рендера, и при разном числе раундов у соседних
                        // строк он иначе оказывается на разном расстоянии от
                        // зазора между колонками. Зеркальная сетка уже начинается
                        // с финала сразу после зазора — с ней ничего делать не
                        // нужно. Так «точка встречи» финалов пары всегда на
                        // одной вертикальной линии независимо от размера сеток,
                        // а разделитель-бордер ложится точно на границу колонки.
                        row.length > 1 && indexInRow === 0
                          ? { justifySelf: "end" }
                          : undefined
                      }
                    >
                      {/* 1. Категория: фиксированная высота — заголовки
                        разной длины (но одна строка, truncate) не сдвигают
                        сетки в ряду друг относительно друга по вертикали. */}
                      <h3
                        className="mb-1 h-5 truncate text-sm font-semibold leading-5"
                        style={
                          isMobile ? { maxWidth: MOBILE_CARD_W } : undefined
                        }
                        title={label}
                      >
                        {label}
                      </h3>
                      {/* 2. Этапы (раунды), выровнены по колонкам сетки */}
                      <StageRow totalRounds={totalRounds} mirrored={mirrored} />
                      {/* 3. Сетка: minTreeHeight выравнивает финалы и раунды
                        по самой высокой сетке в ряду. */}
                      <BracketVisualization
                        bracket={bracket}
                        highlightQuery={highlightQuery}
                        highlightMatId={highlightMatId}
                        // На телефонах переход на бой по тапу отключён — тап
                        // конфликтует с пан/зум-жестами; на планшетах и
                        // десктопе ссылка работает.
                        onFightClick={isPhone ? undefined : onFightClick}
                        showRoundHeaders={false}
                        mirrored={mirrored}
                        minTreeHeight={rowTreeHeight}
                      />
                    </section>
                  );
                });
              },
            )}
          </div>
        </div>
      </div>

      {/* Зум нужен и на десктопе — общая сетка широкая, точный масштаб
          удобнее ставить кнопками, чем полагаться на жесты/колесо мыши.
          Раньше панель показывалась только в мобильной/инлайн-раскладке. */}
      <BracketZoomControls
        zoom={zoom}
        onZoomBy={zoomBy}
        onFit={() => fit()}
        fitIcon={LayoutGrid}
        fitLabel="Показать всё"
        variant={isModal ? "floating" : "bar"}
      />
    </div>
  );
}
