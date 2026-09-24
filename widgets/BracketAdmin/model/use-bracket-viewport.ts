"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { RefObject } from "react";

import { usePinchZoom } from "@/shared/hooks/usePinchZoom";

/** Режим вписывания: целиком (`contain`) или только по ширине (`width`). */
export type FitMode = "contain" | "width";

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2.5;

type UseBracketViewportArgs = {
  /** Корневой элемент оверлея (для нативного fullscreen). */
  rootRef: RefObject<HTMLDivElement | null>;
  /** Скролл-контейнер: его размеры задают доступную область для fit. */
  viewRef: RefObject<HTMLDivElement | null>;
  /** Обёртка-«холстер»: ей задаются размеры (база × зум) для скролла. */
  holderRef: RefObject<HTMLDivElement | null>;
  /** Внутренний элемент, который масштабируется через transform: scale. */
  innerRef: RefObject<HTMLDivElement | null>;
  /** Режим вписывания при авто-fit. */
  fitMode?: FitMode;
  /** Включён ли нативный fullscreen. */
  nativeFullscreen?: boolean;
  /** Закрытие оверлея (Escape / выход из fullscreen). */
  onClose: () => void;
};

/**
 * Общая модель просмотра турнирной сетки (общая и одиночная модалки):
 * зум/пан, вписывание, нативный fullscreen, пересчёт при повороте и
 * «не прыгающее» появление.
 *
 * Почему вынесено в один хук: обе модалки используют одну и ту же логику
 * (зум/пан, fit, reveal после перемонтирования дерева по key) — правки
 * достаточно вносить в одном месте.
 */
export function useBracketViewport({
  rootRef,
  viewRef,
  holderRef,
  innerRef,
  fitMode = "contain",
  nativeFullscreen = true,
  onClose,
}: UseBracketViewportArgs) {
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(zoom);
  const enteredFsRef = useRef(false);
  // Первый корректный fit уже выполнен. До него holder скрыт (invisible),
  // чтобы не показать кадр в 100%, который затем «прыжком» ужимался.
  const fittedRef = useRef(false);
  // Стабильная ссылка на onClose, чтобы не перезапускать fullscreen-эффект.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const clampZoom = useCallback(
    (value: number) =>
      Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100)),
    [],
  );

  /** Единая точка смены зума: React-state и zoomRef синхронно. */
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

  /**
   * Зум применяется прямо в DOM, без ре-рендера: transform: scale —
   * композитная операция, layout содержимого не пересчитывается. Холстер
   * задаёт размеры под скролл: w/h = базовые размеры × зум.
   */
  const applyZoomDom = useCallback(
    (z: number) => {
      const holder = holderRef.current;
      const inner = innerRef.current;
      if (!holder || !inner) return;
      const w = Number(holder.dataset.baseW ?? 0);
      const h = Number(holder.dataset.baseH ?? 0);
      holder.style.width = `${w * z}px`;
      holder.style.height = `${h * z}px`;
      inner.style.transform = `scale(${z})`;
      zoomRef.current = z;
    },
    [holderRef, innerRef],
  );

  /**
   * Показать холстер и разрешить применение зума. Идемпотентно и БЕЗ раннего
   * выхода по флагу: при повороте дерево может перемонтироваться (key), снова
   * получая класс invisible из JSX — поэтому класс нужно снимать всегда.
   */
  const reveal = useCallback(() => {
    fittedRef.current = true;
    if (holderRef.current) holderRef.current.classList.remove("invisible");
  }, [holderRef]);

  const onGestureEnd = useCallback((z: number) => {
    setZoom(z);
    zoomRef.current = z;
  }, []);

  usePinchZoom(
    viewRef,
    applyZoomDom,
    () => zoomRef.current,
    MIN_ZOOM,
    MAX_ZOOM,
    onGestureEnd,
  );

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
  }, [viewRef]);

  /** Синхронизировать базовые размеры содержимого в dataset холстера. */
  const syncBaseSize = useCallback(() => {
    const holder = holderRef.current;
    const inner = innerRef.current;
    if (!holder || !inner) return false;
    const w = inner.offsetWidth;
    const h = inner.offsetHeight;
    holder.dataset.baseW = String(w);
    holder.dataset.baseH = String(h);
    return w > 0 && h > 0;
  }, [holderRef, innerRef]);

  /** Вписать содержимое в экран (синхронно в DOM, затем показать). */
  const fit = useCallback(
    (mode: FitMode = fitMode) => {
      const inner = innerRef.current;
      const viewport = measureViewport();
      if (!inner || !viewport) return;
      if (!syncBaseSize()) return;
      const baseW = inner.offsetWidth;
      const baseH = inner.offsetHeight;
      if (baseW <= 0 || baseH <= 0) return;
      const scaleW = viewport.availW / baseW;
      const scaleH = viewport.availH / baseH;
      const raw = mode === "width" ? scaleW : Math.min(scaleW, scaleH);
      // Автоподгонка никогда не увеличивает сетку сверх 100%: на больших
      // экранах небольшая сетка (мало боёв/раундов) иначе растягивалась бы
      // во весь вьюпорт вплоть до MAX_ZOOM, становясь неоправданно крупной.
      // Приближать вручную (+ / жест) по-прежнему можно до MAX_ZOOM.
      const next = clampZoom(Math.min(raw, 1));
      zoomRef.current = next;
      applyZoomDom(next);
      reveal();
      applyZoom(next);
    },
    [
      applyZoom,
      applyZoomDom,
      clampZoom,
      fitMode,
      innerRef,
      measureViewport,
      reveal,
      syncBaseSize,
    ],
  );

  const close = useCallback(() => {
    onCloseRef.current();
  }, []);

  // Нативный fullscreen + пересчёт масштаба при его включении.
  useEffect(() => {
    if (!nativeFullscreen) return;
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
        // FS заблокирован (iOS Safari и т.п.) — CSS-оверлея fixed inset-0
        // достаточно, пересчитываем по реальному вьюпорту.
        fit(fitMode);
      }
    })();

    const onFsChange = () => {
      if (document.fullscreenElement) {
        requestAnimationFrame(() => fit(fitMode));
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
  }, [nativeFullscreen, rootRef, fit, fitMode, close]);

  // Измерение и начальный fit ДО первой отрисовки + reveal.
  useLayoutEffect(() => {
    if (!syncBaseSize()) return;
    fit(fitMode);
  }, [fit, fitMode, syncBaseSize]);

  // Страховка: если fit не сработал (нулевые размеры), показываем в rAF.
  useEffect(() => {
    if (fittedRef.current) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      fit(fitMode);
      raf2 = requestAnimationFrame(() => reveal());
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Синхронизируем DOM-зум со state только ПОСЛЕ первого фита: до него
  // zoom=1 перетёр бы уже применённый масштаб обратно на scale(1).
  useLayoutEffect(() => {
    if (!fittedRef.current) return;
    applyZoomDom(zoom);
  }, [zoom, applyZoomDom]);

  // Содержимое может вырасти после загрузки — держим размеры актуальными.
  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const update = () => {
      const prevW = Number(holderRef.current?.dataset.baseW ?? 0);
      const prevH = Number(holderRef.current?.dataset.baseH ?? 0);
      const w = inner.offsetWidth;
      const h = inner.offsetHeight;
      if (prevW === w && prevH === h) return;
      if (!syncBaseSize()) return;
      if (!fittedRef.current) {
        fit(fitMode);
        return;
      }
      applyZoomDom(zoomRef.current);
    };
    const ro = new ResizeObserver(update);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [applyZoomDom, fit, fitMode, innerRef, holderRef, syncBaseSize]);

  // Поворот/ресайз: пересчитываем масштаб с задержками (вьюпорт меняет
  // размеры ПОСЛЕ анимации поворота). Reveal внутри fit гарантирует, что
  // после перемонтирования дерева (key при смене ориентации) оно снова
  // станет видимым.
  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    const refit = () => fit(fitMode);
    const onResizeOrOrientation = () => {
      timers.forEach(clearTimeout);
      timers = [
        setTimeout(() => requestAnimationFrame(refit), 0),
        setTimeout(() => requestAnimationFrame(refit), 120),
        setTimeout(() => requestAnimationFrame(refit), 320),
      ];
    };
    window.addEventListener("orientationchange", onResizeOrOrientation);
    window.addEventListener("resize", onResizeOrOrientation);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("orientationchange", onResizeOrOrientation);
      window.removeEventListener("resize", onResizeOrOrientation);
    };
  }, [fit, fitMode]);

  return {
    zoom,
    zoomRef,
    clampZoom,
    applyZoom,
    applyZoomDom,
    zoomBy,
    fit,
    reveal,
  };
}
