'use client';

import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';

import { Maximize2, Minus, Plus, X } from 'lucide-react';

import { BracketVisualization } from '@/entities/bracket';
import type { BracketDto } from '@/entities/bracket';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { Button } from '@/shared/ui/button';
import { useBracketViewport } from '../model/use-bracket-viewport';

type BracketFullscreenProps = {
  bracket: Pick<BracketDto, 'id' | 'bracketSize' | 'fights'>;
  title: string;
  meta?: string;
  highlightQuery?: string;
  highlightMatId?: string | null;
  onClose: () => void;
  onFightClick?: (fightId: string) => void;
};

/** Full-viewport bracket view for hall screens / TV. */
export function BracketFullscreen({
  bracket,
  title,
  highlightQuery,
  highlightMatId,
  onClose,
  onFightClick,
}: BracketFullscreenProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  // Обёртка-«холстер» (задаёт размер для скролла) и внутреннее дерево
  // (масштабируется transform: scale — без re-layout содержимого).
  const holderRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  // Расширяем до 1024px — включаем планшеты.
  const isMobile = useMediaQuery('(max-width: 1024px)');
  const isPortrait = useMediaQuery('(orientation: portrait)');
  // В портрете показываем вертикальную вёрстку сетки (раунды сверху вниз).
  const isVertical = isMobile && isPortrait;
  // Фиксированная ширина горизонтального дерева: карточки боя не меняют
  // ширину при зуме. Геометрия CompactBracket: колонка раунда 200px
  // (карточка 192px), между колонками svg-коннектор 24px, gap 4px.
  // W = 200·N + 32·(N−1) → каждая колонка ровно 200px при любом зуме.
  const totalRounds = useMemo(
    () =>
      Math.max(
        Math.max(0, ...bracket.fights.map((f) => f.round)),
        Math.round(Math.log2(bracket.bracketSize)),
      ),
    [bracket],
  );
  const treeWidth = 232 * totalRounds - 32;

  // На мобильных вписываем сетку ЦЕЛИКОМ, на десктопе — по ширине.
  const fitMode = isMobile ? 'contain' : 'width';
  const { zoom, zoomRef, applyZoomDom, zoomBy, fit, reveal } = useBracketViewport({
    rootRef,
    viewRef,
    holderRef,
    innerRef,
    fitMode,
    nativeFullscreen: true,
    onClose,
  });

  const close = useCallback(() => onClose(), [onClose]);

  // Смена ориентации перемонтирует дерево (key): оно снова получает
  // invisible из JSX, поэтому снимаем класс, пересчитываем масштаб и
  // применяем зум к новому DOM-дереву.
  useLayoutEffect(() => {
    reveal();
    fit();
    applyZoomDom(zoomRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVertical]);

  // Блокируем скролл страницы, компенсируя ширину скроллбара — иначе фон
  // дёргается дважды: при открытии (скроллбар исчез) и при закрытии (вернулся).
  // visibility: hidden убрана — она вызывает чёрный экран при повороте
  // (скрытая страница рендерится чёрной под модалкой на некоторых
  // мобильных браузерах). overflow: hidden достаточно для блокировки скролла.
  useLayoutEffect(() => {
    const { body } = document;
    const prevOverflow = body.style.overflow;
    const prevPaddingRight = body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPaddingRight;
    };
  }, []);

  const treeContent = (
    <BracketVisualization
      bracket={bracket}
      highlightQuery={highlightQuery}
      highlightMatId={highlightMatId}
      // На мобильных убираем переход на бой по тапу по карточке: тап
      // конфликтует с пан/зум-жестами. Просмотр боёв — через «Бои».
      onFightClick={isMobile ? undefined : onFightClick}
      // В портрете на мобилке/планшете — вертикальная вёрстка сетки
      // (раунды сверху вниз), в альбомной и на desktop — обычное дерево.
      vertical={isVertical}
    />
  );

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex flex-col bg-background"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      // Оверлей остаётся видимым, пока фон страницы скрыт (см. скролл-лок).
      // translateZ(0) выносит оверлей в отдельный GPU-слой: при повороте
      // браузер перерисовывает его целиком и не показывает остаточный кадр
      // предыдущего экрана из устаревшего композитного буфера.
      style={{ visibility: 'visible', transform: 'translateZ(0)' }}
    >
      {/* Единая компактная шапка в потоке: одна строка, не перекрывает сетку.
            На телефоне — только название + иконка закрытия, мета — от md. */}
      <header
        className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-1.5 md:px-4"
        style={{ paddingTop: 'max(0.375rem, env(safe-area-inset-top, 0px))' }}
      >
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold leading-tight md:text-base">
            {title}
          </h2>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Закрыть"
          title="Закрыть"
          className="h-8 w-8 shrink-0 md:hidden"
          onClick={close}
        >
          <X className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="hidden shrink-0 gap-1.5 md:inline-flex"
          onClick={close}
        >
          <X className="h-3.5 w-3.5" />
          Закрыть
        </Button>
      </header>

      <div
        ref={viewRef}
        className="min-h-0 flex-1 bg-background select-none [touch-action:none] overflow-auto overscroll-contain p-3 pb-16 md:p-4 md:pb-4 lg:p-6"
        style={{
          // Панель зума снизу — резервируем место, чтобы нижний ряд
          // не прятался за ней, плюс safe-area на телефонах.
          paddingBottom: isMobile
            ? 'calc(4rem + max(0.5rem, env(safe-area-inset-bottom, 0px)))'
            : undefined,
        }}
      >
        {/* Холстер задаёт размеры под скролл (база × зум), внутреннее дерево
            масштабируется transform: scale — композитная операция без
            re-layout содержимого (CSS zoom перевёрстывал всё дерево на каждый
            кадр жеста и дёргался). Якорь — левый-верхний угол: канвас с
            паном/зумом предсказуем с якорем в начале. Без fade-in: анимация
            от opacity:0 давала чёрный кадр при смене ориентации. */}
        {/* Дерево скрыто до первого корректного вписывания (invisible) —
            иначе первый кадр показывал сетку в 100% и она «прыгала» до
            вписанного масштаба. revealTree снимает класс после fit. */}
        <div
          key={isVertical ? 'vertical' : 'horizontal'}
          ref={holderRef}
          className="invisible"
        >
          <div
            ref={innerRef}
            className="w-max"
            style={{
              width: isVertical ? undefined : treeWidth,
              transformOrigin: 'top left',
            }}
          >
            {treeContent}
          </div>
        </div>
      </div>

      {/* Мобильная панель масштаба: листать и приближать дерево спокойно. */}
      {isMobile ? (
        <div
          className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-border bg-background/95 p-1 shadow-lg backdrop-blur"
          style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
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
            aria-label="Показать всю сетку"
            title="Показать всю сетку"
            onClick={() => fit()}
          >
            <Maximize2 className="h-3.5 w-3.5" />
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
