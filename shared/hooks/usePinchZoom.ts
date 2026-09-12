"use client";

import { useEffect, useRef, type RefObject } from "react";

type Point = { id: number; x: number; y: number };

const CLICK_SUPPRESS_DISTANCE = 6;

function getDistance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Пан и pinch-zoom на pointer-событиях.
 *
 * Контейнер должен иметь `touch-action: none`: если разрешить браузеру
 * трактовать жест как скролл, он в середине жеста присылает pointercancel
 * и зум «срабатывает и резко отменяется». Поэтому браузеру жест не отдаём:
 * - один палец / зажатая мышь — пан контейнера (scrollLeft/scrollTop);
 * - два пальца — pinch-зум: инкрементально от дистанции прошлого кадра,
 *   микродвижения < 2px игнорируются, применение батчится через rAF;
 * - клик по карточке подавляется, если жест был паном/пинчем.
 */
export function usePinchZoom(
  containerRef: RefObject<HTMLElement | null>,
  onZoom: (zoom: number) => void,
  getZoom: () => number,
  minZoom: number = 0.35,
  maxZoom: number = 2.5,
  onGestureEnd?: (zoom: number) => void,
) {
  const pointers = useRef<Map<number, Point>>(new Map());
  const prevDistance = useRef(0);
  const prevPanPoint = useRef<Point | null>(null);
  const isPinching = useRef(false);
  const isPanning = useRef(false);
  const movedDistance = useRef(0);
  const currentZoom = useRef(1);
  const pendingZoom = useRef<number | null>(null);
  const rafId = useRef(0);
  // Фокальная точка пинча: контентная координата под серединой пальцев
  // остаётся под пальцами при зуме (иначе zoom тянется от левого угла).
  const focal = useRef<{ x: number; y: number } | null>(null);
  const origin = useRef<{
    left: number;
    top: number;
    padX: number;
    padY: number;
  } | null>(null);
  const pendingScroll = useRef<{ x: number; y: number } | null>(null);
  const onZoomRef = useRef(onZoom);
  onZoomRef.current = onZoom;
  const getZoomRef = useRef(getZoom);
  getZoomRef.current = getZoom;
  const onGestureEndRef = useRef(onGestureEnd);
  onGestureEndRef.current = onGestureEnd;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const flushZoom = () => {
      rafId.current = 0;
      if (pendingZoom.current === null) return;
      onZoomRef.current(pendingZoom.current);
      pendingZoom.current = null;
      // Скролл-коррекция применяем сразу после обновления zoom в DOM:
      // контентная точка под серединой пальцев возвращается под пальцы.
      const s = pendingScroll.current;
      pendingScroll.current = null;
      if (s) {
        el.scrollLeft = s.x;
        el.scrollTop = s.y;
      }
    };

    const applyZoom = (factor: number) => {
      const raw = Math.min(
        maxZoom,
        Math.max(minZoom, currentZoom.current * factor),
      );
      const next = Math.round(raw * 1000) / 1000;
      if (next === currentZoom.current) return;
      currentZoom.current = next;
      // Батчим: применяем последний зум за кадр, а не на каждое событие.
      pendingZoom.current = next;
      if (!rafId.current) {
        rafId.current = requestAnimationFrame(flushZoom);
      }
    };

    const endGesture = () => {
      isPinching.current = false;
      isPanning.current = false;
      prevDistance.current = 0;
      prevPanPoint.current = null;
      focal.current = null;
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
        rafId.current = 0;
      }
      flushZoom();
      // Синхронизируем состояние приложения с АКТУАЛЬНЫМ зумом. Нельзя
      // отправлять внутренний currentZoom: он не знает о программных
      // изменениях масштаба (fitToScreen/кнопки зума зовут applyZoomDom
      // напрямую), поэтому остаётся равным 1. Из-за этого обычный тап
      // без жеста присылал onGestureEnd(1) и сетка скачком меняла размер.
      const actual = getZoomRef.current();
      currentZoom.current = actual;
      onGestureEndRef.current?.(actual);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType !== "touch") return;
      const isFirst = pointers.current.size === 0;
      const point = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
      pointers.current.set(event.pointerId, point);

      if (isFirst) {
        // Один палец: потенциальный пан (и кандидат на клик).
        movedDistance.current = 0;
        isPanning.current = true;
        prevPanPoint.current = point;
        return;
      }
      if (pointers.current.size === 2) {
        // Второй палец: переключаемся на pinch.
        isPanning.current = false;
        prevPanPoint.current = null;
        const pts = Array.from(pointers.current.values());
        const distance = getDistance(pts[0], pts[1]);
        if (distance > 0) {
          prevDistance.current = distance;
          currentZoom.current = getZoomRef.current();
          isPinching.current = true;
          // Фиксируем контентную точку под серединой пальцев — она остаётся
          // под пальцами при зуме (zoom сам масштабирует от левого угла).
          const rect = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          const padX = Number.parseFloat(cs.paddingLeft) || 0;
          const padY = Number.parseFloat(cs.paddingTop) || 0;
          origin.current = { left: rect.left, top: rect.top, padX, padY };
          const midX = (pts[0].x + pts[1].x) / 2 - rect.left - padX;
          const midY = (pts[0].y + pts[1].y) / 2 - rect.top - padY;
          focal.current = {
            x: (el.scrollLeft + midX) / currentZoom.current,
            y: (el.scrollTop + midY) / currentZoom.current,
          };
        }
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pointers.current.has(event.pointerId)) return;
      const point = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
      pointers.current.set(event.pointerId, point);

      if (isPinching.current && pointers.current.size >= 2) {
        const pts = Array.from(pointers.current.values());
        if (pts.length < 2) return;
        const distance = getDistance(pts[0], pts[1]);
        if (prevDistance.current <= 0) return;
        if (Math.abs(distance - prevDistance.current) < 2) return;
        movedDistance.current += Math.abs(distance - prevDistance.current);
        applyZoom(distance / prevDistance.current);
        prevDistance.current = distance;
        // Коррекция скролла: точка под серединой пальцев возвращается под
        // пальцы после смены zoom (движение середины = пан во время зума).
        const o = origin.current;
        const f = focal.current;
        if (o && f) {
          const midX = (pts[0].x + pts[1].x) / 2 - o.left - o.padX;
          const midY = (pts[0].y + pts[1].y) / 2 - o.top - o.padY;
          pendingScroll.current = {
            x: f.x * currentZoom.current - midX,
            y: f.y * currentZoom.current - midY,
          };
          // Зум упёрся в границу (flush не запланирован) — пан пальцами
          // по-прежнему должен работать: применяем скролл сразу, layout
          // при неизменном zoom актуален.
          if (!rafId.current) {
            const s = pendingScroll.current;
            pendingScroll.current = null;
            el.scrollLeft = s.x;
            el.scrollTop = s.y;
          }
        }
        return;
      }

      if (
        isPanning.current &&
        prevPanPoint.current &&
        pointers.current.size === 1
      ) {
        const dx = point.x - prevPanPoint.current.x;
        const dy = point.y - prevPanPoint.current.y;
        prevPanPoint.current = point;
        movedDistance.current += Math.hypot(dx, dy);
        // Пан делаем сами: touch-action none отключил нативный скролл.
        if (movedDistance.current > CLICK_SUPPRESS_DISTANCE) {
          el.scrollLeft -= dx;
          el.scrollTop -= dy;
        }
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      pointers.current.delete(event.pointerId);
      const gestureActive = isPinching.current || isPanning.current;
      const gestureOver = isPinching.current
        ? pointers.current.size < 2
        : pointers.current.size === 0;
      if (gestureActive && gestureOver) {
        pointers.current.clear();
        endGesture();
      }
    };

    // Пан/пинч не должны «кликать» карточку боя после прокрутки.
    const onClickCapture = (event: MouseEvent) => {
      if (movedDistance.current > CLICK_SUPPRESS_DISTANCE) {
        movedDistance.current = 0;
        event.preventDefault();
        event.stopPropagation();
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("click", onClickCapture, true);

    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      el.removeEventListener("click", onClickCapture, true);
    };
  }, [containerRef, minZoom, maxZoom]);
}
