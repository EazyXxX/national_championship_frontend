"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { LayoutGrid, Minus, Plus, X } from "lucide-react";

import { BracketVisualization } from "@/entities/bracket";
import type { BracketDto } from "@/entities/bracket";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { usePinchZoom } from "@/shared/hooks/usePinchZoom";
import { Button } from "@/shared/ui/button";

type BracketOverviewProps = {
  brackets: BracketDto[];
  title: string;
  meta?: string;
  onClose: () => void;
  onFightClick?: (fightId: string) => void;
  /** 'modal' — полноэкранный оверлей (мобильные/планшеты),
   *  'inline' — блок в потоке страницы (десктоп). */
  variant?: 'modal' | 'inline';
};

const CARD_W = 520;

export function BracketOverview({
  brackets,
  title,
  meta,
  onClose,
  onFightClick,
  variant = 'modal',
}: BracketOverviewProps) {
  const isModal = variant === 'modal';
  const rootRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const enteredFsRef = useRef(false);
  const viewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const canvasInnerRef = useRef<HTMLDivElement>(null);
  const canvasSizeRef = useRef({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(zoom);
  // Планшеты и телефоны — до 1024px включительно.
  const isMobile = useMediaQuery("(max-width: 1024px)");
  // Планшеты/широкие экраны с touch — 2 колонки, телефоны — 1.
  const isNarrow = useMediaQuery("(max-width: 640px)");
  // Число колонок полотна: телефоны — 1, всё прочее — 2 (сетки видны вместе).
  const columns = isNarrow ? 1 : 2;

  const clampZoom = useCallback(
    (value: number) => Math.min(2.5, Math.max(0.2, Math.round(value * 100) / 100)),
    [],
  );

  const applyZoom = useCallback(
    (next: number) => {
      const clamped = clampZoom(next);
      zoomRef.current = clamped;
      setZoom(clamped);
    },
    [clampZoom],
  );

  const applyZoomDom = useCallback((z: number) => {
    const holder = canvasRef.current;
    const inner = canvasInnerRef.current;
    if (!holder || !inner) return;
    const { w, h } = canvasSizeRef.current;
    holder.style.width = `${w * z}px`;
    holder.style.height = `${h * z}px`;
    inner.style.transform = `scale(${z})`;
    zoomRef.current = z;
  }, []);

  const onGestureEnd = useCallback((z: number) => {
    setZoom(z);
    zoomRef.current = z;
  }, []);

  usePinchZoom(
    viewRef,
    applyZoomDom,
    () => zoomRef.current,
    0.2,
    2.5,
    onGestureEnd,
  );

  const fitToScreen = useCallback(() => {
    const inner = canvasInnerRef.current;
    const view = viewRef.current;
    if (!inner || !view) return;
    const cs = getComputedStyle(view);
    const availW =
      view.clientWidth -
      Number.parseFloat(cs.paddingLeft) -
      Number.parseFloat(cs.paddingRight);
    const availH =
      view.clientHeight -
      Number.parseFloat(cs.paddingTop) -
      Number.parseFloat(cs.paddingBottom);
    const baseW = inner.offsetWidth;
    const baseH = inner.offsetHeight;
    if (availW <= 0 || availH <= 0 || baseW <= 0 || baseH <= 0) return;
    applyZoom(Math.min(availW / baseW, availH / baseH));
  }, [applyZoom]);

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

  // Нативный fullscreen + пересчёт масштаба и перерисовка при повороте.
  useEffect(() => {
    if (!isModal) return;
    let cancelled = false;
    const el = rootRef.current;
    void (async () => {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen().catch(() => {});
        }
        if (cancelled || !el) return;
        await el.requestFullscreen();
        if (document.fullscreenElement === el) enteredFsRef.current = true;
      } catch {
        fitToScreen();
      }
    })();

    const onFsChange = () => {
      if (document.fullscreenElement) {
        requestAnimationFrame(() => fitToScreen());
      }
      if (enteredFsRef.current && !document.fullscreenElement) {
        enteredFsRef.current = false;
        close();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };

    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      enteredFsRef.current = false;
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("keydown", onKey);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [close, fitToScreen, isModal]);

  // Измеряем полотно и вписываем целиком до первой отрисовки.
  useLayoutEffect(() => {
    const inner = canvasInnerRef.current;
    if (!inner) return;
    canvasSizeRef.current = {
      w: inner.offsetWidth,
      h: inner.offsetHeight,
    };
    fitToScreen();
  }, [fitToScreen, brackets]);

  useLayoutEffect(() => {
    applyZoomDom(zoom);
  }, [zoom, applyZoomDom]);

  // Полотно растёт после загрузки — держим размеры холстера актуальными.
  useEffect(() => {
    const inner = canvasInnerRef.current;
    if (!inner) return;
    const update = () => {
      const w = inner.offsetWidth;
      const h = inner.offsetHeight;
      const prev = canvasSizeRef.current;
      if (prev.w === w && prev.h === h) return;
      canvasSizeRef.current = { w, h };
      applyZoomDom(zoomRef.current);
    };
    const ro = new ResizeObserver(update);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [applyZoomDom]);

  // Поворот/ресайз: пересчёт масштаба с небольшой задержкой (вьюпорт меняет
  // размеры после анимации поворота).
  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    const refit = () => fitToScreen();
    const onResizeOrOrientation = () => {
      timers.forEach(clearTimeout);
      timers = [
        setTimeout(() => requestAnimationFrame(refit), 0),
        setTimeout(() => requestAnimationFrame(refit), 150),
        setTimeout(() => requestAnimationFrame(refit), 350),
      ];
    };
    window.addEventListener("orientationchange", onResizeOrOrientation);
    window.addEventListener("resize", onResizeOrOrientation);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("orientationchange", onResizeOrOrientation);
      window.removeEventListener("resize", onResizeOrOrientation);
    };
  }, [fitToScreen]);

  return (
    <div
      ref={rootRef}
      className={
        isModal
          ? "fixed inset-0 z-50 flex-col bg-background"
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
        <div ref={canvasRef}>
          <div
            ref={canvasInnerRef}
            className="grid gap-x-8 gap-y-6"
            style={{
              // Детерминированное полотно: 1 колонка на телефоне, 2 — шире.
              // Вся сетка — один холст, который целиком вписывается (contain)
              // и скроллится/масштабируется как единое целое.
              gridTemplateColumns: isMobile
                ? `repeat(${columns}, minmax(${CARD_W}px, 1fr))`
                : `repeat(${columns}, minmax(0, 1fr))`,
              transformOrigin: "top left",
              width: isMobile ? undefined : `${CARD_W * columns + 32 * (columns - 1)}px`,
            }}
          >
            {brackets.map((bracket) => {
              const label = `${bracket.weightCategory.discipline.displayName} · ${bracket.weightCategory.ageGroup.name} · ${bracket.weightCategory.label} кг`;

              return (
                <section key={bracket.id} className="flex flex-col">
                  <h3
                    className="mb-2 truncate text-sm font-semibold"
                    title={label}
                  >
                    {label}
                  </h3>
                  <BracketVisualization
                    bracket={bracket}
                    onFightClick={isMobile ? undefined : onFightClick}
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
            onClick={() => applyZoom(zoomRef.current - 0.25)}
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
            onClick={fitToScreen}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label="Увеличить масштаб"
            onClick={() => applyZoom(zoomRef.current + 0.25)}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
