'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { Maximize2, Minus, Minimize2, Plus } from 'lucide-react';

import { BracketVisualization } from '@/entities/bracket';
import type { BracketDto } from '@/entities/bracket';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { usePinchZoom } from '@/shared/hooks/usePinchZoom';
import { Button } from '@/shared/ui/button';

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
  const closingRef = useRef(false);
  // Флаг «нативный фуллскрин включила именно эта модалка» — по нему отличаем
  // свой выход из FS от чужих событий fullscreenchange.
  const enteredFsRef = useRef(false);
  // Расширяем до 1024px — включаем планшеты.
  const isMobile = useMediaQuery('(max-width: 1024px)');
  const isPortrait = useMediaQuery('(orientation: portrait)');
  // В портрете показываем вертикальную вёрстку сетки (раунды сверху вниз).
  const isVertical = isMobile && isPortrait;
  // Фиксированная ширина горизонтального дерева: карточки боя не меняют
  // ширину при зуме. Геометрия CompactBracket: колонка раунда 200px
  // (карточка 192px — влезают статус · ковёр · время, как в вертикальном
  // виде), между колонками svg-коннектор 24px, между flex-детьми gap 4px.
  // W = 200·N + 32·(N−1) → каждая колонка ровно 200px при любом зуме.
  const totalRounds = Math.max(1, Math.round(Math.log2(bracket.bracketSize)));
  const treeWidth = 232 * totalRounds - 32;
  const viewRef = useRef<HTMLDivElement>(null);
  // Обёртка-«холстер» (задаёт размер для скролла) и внутреннее дерево
  // (масштабируется transform: scale — без re-layout содержимого).
  const treeRef = useRef<HTMLDivElement>(null);
  const treeInnerRef = useRef<HTMLDivElement>(null);
  // Базовые (немасштабированные) размеры дерева.
  const treeSizeRef = useRef({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  // Актуальный зум: синхронизируется в applyZoomDom и onGestureEnd,
  // чтобы getZoom возвращал точное значение DOM-зума даже до re-render.
  const zoomRef = useRef(zoom);

  const clampZoom = useCallback((value: number) =>
    Math.min(2.5, Math.max(0.2, Math.round(value * 100) / 100)),
  []);

  // Единая точка смены зума: обновляем и React-state, и zoomRef синхронно,
  // иначе pinch стартует со stale-значением (getZoom возвращал бы старое,
  // и первый кадр жеста «прыгал»).
  const applyZoom = useCallback(
    (next: number) => {
      const clamped = clampZoom(next);
      zoomRef.current = clamped;
      setZoom(clamped);
    },
    [clampZoom],
  );

  const zoomBy = useCallback(
    (delta: number) => applyZoom(zoomRef.current + delta),
    [applyZoom],
  );

  // Зум применяется ПРЯМО в DOM, без ре-рендера: transform: scale —
  // композитная операция, layout дерева не пересчитывается (CSS zoom
  // перевёрстывал всё дерево каждый кадр — отсюда дёрганье). Обёртка-холстер
  // задаёт размеры под скролл: w/h = базовые размеры × зум.
  const applyZoomDom = useCallback((z: number) => {
    const holder = treeRef.current;
    const inner = treeInnerRef.current;
    if (!holder || !inner) return;
    const { w, h } = treeSizeRef.current;
    holder.style.width = `${w * z}px`;
    holder.style.height = `${h * z}px`;
    inner.style.transform = `scale(${z})`;
    zoomRef.current = z;
  }, []);

  const onGestureEnd = useCallback((z: number) => {
    setZoom(z);
    zoomRef.current = z;
  }, []);

  /** Доступная область вьюпорта внутри padding контейнера. */
  const measureViewport = useCallback(() => {
    const view = viewRef.current;
    if (!view) return null;
    const cs = getComputedStyle(view);
    const availW =
      view.clientWidth -
      Number.parseFloat(cs.paddingLeft) -
      Number.parseFloat(cs.paddingRight);
    const availH =
      view.clientHeight -
      Number.parseFloat(cs.paddingTop) -
      Number.parseFloat(cs.paddingBottom);
    if (availW <= 0 || availH <= 0) return null;
    return { availW, availH };
  }, []);

  /**
   * Вписать сетку в экран.
   * - `contain` (по умолчанию на мобильных): помещаем сетку ЦЕЛИКОМ —
   *   масштаб = min(ширина, высота). Пользователь сразу видит всю сетку,
   *   а затем может приблизить/уменьшить жестом или кнопками.
   * - `width`: вписать по ширине (как раньше) — на десктопе/по кнопке.
   */
  const fitToScreen = useCallback(
    (mode: 'contain' | 'width' = 'contain') => {
      const inner = treeInnerRef.current;
      const viewport = measureViewport();
      if (!inner || !viewport) return;
      // offsetWidth/Height не зависят от transform: это база без масштаба.
      const baseW = inner.offsetWidth;
      const baseH = inner.offsetHeight;
      if (baseW <= 0 || baseH <= 0) return;
      const scaleW = viewport.availW / baseW;
      const scaleH = viewport.availH / baseH;
      const next = mode === 'width' ? scaleW : Math.min(scaleW, scaleH);
      applyZoom(next);
    },
    [applyZoom, measureViewport],
  );

  // Десктоп/по кнопке: вписать по ширине (дерево там шире, чем высокий
  // вьюпорт — важен именно fit по ширине).
  const fitToWidth = useCallback(
    () => fitToScreen('width'),
    [fitToScreen],
  );

  // Жесты: один палец — пан, два — pinch-зум вокруг точки под пальцами.
  usePinchZoom(viewRef, applyZoomDom, () => zoomRef.current, 0.2, 2.5, onGestureEnd);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    onClose();
  }, [onClose]);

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

  // Нативный фуллскрин — прячет адресную строку браузера. Если нативный FS
  // заблокирован (iOS Safari и т.п.), CSS-оверлея fixed inset-0 достаточно.
  // Гонки погашены: (а) перед запросом дожидаемся завершения прошлого выхода
  // из FS; (б) закрываемся по fullscreenchange только если FS включали сами;
  // (в) StrictMode-safe: «отменённый» инстанс не сбрасывает уже включённый FS.
  useEffect(() => {
    let cancelled = false;
    const el = rootRef.current;
    void (async () => {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen().catch(() => {});
        }
        if (cancelled || !el) return;
        await el.requestFullscreen();
        if (document.fullscreenElement !== el) return;
        enteredFsRef.current = true;
        if (cancelled && !el.isConnected) {
          enteredFsRef.current = false;
          void document.exitFullscreen().catch(() => {});
        }
      } catch {
        // FS не удался — вьюпорт остался прежним. На мобильных fit уже
        // был по вьюпорту (ничего не меняем), на десктопе пересчитываем
        // по реальному вьюпорту вместо screen.width.
        fitToWidth();
      }
    })();

     const onFsChange = () => {
       // При входе в fullscreen вьюпорт меняется — пересчитываем масштаб.
       // На мобильных — contain (вся сетка целиком), на десктопе — по ширине.
       if (document.fullscreenElement) {
         requestAnimationFrame(() =>
           isMobile ? fitToScreen('contain') : fitToWidth(),
         );
       }
      if (enteredFsRef.current && !document.fullscreenElement) {
        enteredFsRef.current = false;
        close();
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('keydown', onKey);

    return () => {
      cancelled = true;
      enteredFsRef.current = false;
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('keydown', onKey);

      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [close, fitToWidth, fitToScreen, isMobile]);

  // Измерение дерева и начальный fit синхронно ДО первой отрисовки: иначе
  // первый кадр показывал сетку в 100%, и после открытия она «моргала».
  // На мобильных (и после смены ориентации) вписываем сетку ЦЕЛИКОМ —
  // пользователь сразу видит всю сетку, а затем может увеличить/уменьшить.
  // На десктопе — fit по ширине (дерево шире, чем высокий вьюпорт).
  useLayoutEffect(() => {
    const inner = treeInnerRef.current;
    if (!inner) return;
    const w = inner.offsetWidth;
    const h = inner.offsetHeight;
    treeSizeRef.current = { w, h };
    fitToScreen(isMobile ? 'contain' : 'width');
  }, [fitToScreen, isVertical, isMobile]);

  // Синхронизируем DOM-зум с React state после каждого re-render.
  // applyZoomDom пишет в DOM во время pinch-жеста (без re-render);
  // этот эффект гарантирует, что после любого React re-render
  // (кнопки zoom, fitToWidth, onGestureEnd) DOM остаётся в согласованном
  // состоянии — иначе React перезапишет transform/zoom stale значением.
  useLayoutEffect(() => {
    applyZoomDom(zoom);
  }, [zoom, applyZoomDom]);

  // Дерево может вырасти после загрузки данных — держим размеры холстера
  // актуальными (эффект перемонтируется при смене key/ориентации).
  useEffect(() => {
    const inner = treeInnerRef.current;
    if (!inner) return;
    const update = () => {
      const w = inner.offsetWidth;
      const h = inner.offsetHeight;
      const prev = treeSizeRef.current;
      if (prev.w === w && prev.h === h) return;
      treeSizeRef.current = { w, h };
      applyZoomDom(zoomRef.current);
    };
    const ro = new ResizeObserver(update);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [applyZoomDom, isVertical]);

  // Поворот экрана: браузер меняет размеры вьюпорта ПОСЛЕ анимации
  // поворота, поэтому один fit в момент события может использовать ещё
  // старые размеры. Пересчитываем масштаб (contain) в rAF сразу и с
  // небольшой задержкой — сетка сразу показывается целиком, без
  // «остаточного» кадра предыдущего экрана.
  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    const refit = () => {
      fitToScreen(isMobile ? 'contain' : 'width');
    };
    const onResizeOrOrientation = () => {
      timers.forEach(clearTimeout);
      timers = [
        setTimeout(() => requestAnimationFrame(refit), 0),
        setTimeout(() => requestAnimationFrame(refit), 120),
        setTimeout(() => requestAnimationFrame(refit), 320),
      ];
    };
    window.addEventListener('orientationchange', onResizeOrOrientation);
    window.addEventListener('resize', onResizeOrOrientation);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('orientationchange', onResizeOrOrientation);
      window.removeEventListener('resize', onResizeOrOrientation);
    };
  }, [fitToScreen, isMobile]);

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
          aria-label="Свернуть"
          title="Свернуть"
          className="h-8 w-8 shrink-0 md:hidden"
          onClick={close}
        >
          <Minimize2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="hidden shrink-0 gap-1.5 md:inline-flex"
          onClick={close}
        >
          <Minimize2 className="h-3.5 w-3.5" />
          Свернуть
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
        <div
          key={isVertical ? 'vertical' : 'horizontal'}
          ref={treeRef}
        >
          <div
            ref={treeInnerRef}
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
            onClick={() => fitToScreen('contain')}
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
