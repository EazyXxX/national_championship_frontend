"use client";

import { useCallback, useEffect, useRef } from "react";
import type {
  PointerEvent as ReactPointerEvent,
  MouseEvent as ReactMouseEvent,
} from "react";

const LOCK_PX = 12;
const SWIPE_PX = 48;

export function useSwipeGallery(options: {
  enabled: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { enabled, onPrev, onNext } = options;
  const onPrevRef = useRef(onPrev);
  const onNextRef = useRef(onNext);
  onPrevRef.current = onPrev;
  onNextRef.current = onNext;

  const startX = useRef(0);
  const startY = useRef(0);
  const pending = useRef(false);
  const locked = useRef(false);
  const swiped = useRef(false);
  const pointerId = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      pending.current = false;
      locked.current = false;
      pointerId.current = null;
      return;
    }

    const onMove = (event: PointerEvent) => {
      if (pointerId.current !== null && event.pointerId !== pointerId.current) {
        return;
      }
      if (!pending.current && !locked.current) return;

      const dx = event.clientX - startX.current;
      const dy = event.clientY - startY.current;

      if (!locked.current) {
        if (Math.abs(dy) > LOCK_PX && Math.abs(dy) >= Math.abs(dx)) {
          pending.current = false;
          pointerId.current = null;
          return;
        }
        if (Math.abs(dx) <= LOCK_PX) return;
        locked.current = true;
        pending.current = false;
        event.preventDefault();
      }
    };

    const onUp = (event: PointerEvent) => {
      if (pointerId.current !== null && event.pointerId !== pointerId.current) {
        return;
      }
      if (!pending.current && !locked.current) return;

      const dx = event.clientX - startX.current;
      const wasLocked = locked.current;
      pending.current = false;
      locked.current = false;
      pointerId.current = null;

      if (!wasLocked || Math.abs(dx) < SWIPE_PX) return;
      swiped.current = true;
      if (dx > 0) onPrevRef.current();
      else onNextRef.current();
    };

    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [enabled]);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) return;
      if ((event.target as HTMLElement | null)?.closest("button")) return;
      pending.current = true;
      locked.current = false;
      swiped.current = false;
      pointerId.current = event.pointerId;
      startX.current = event.clientX;
      startY.current = event.clientY;
    },
    [enabled],
  );

  const onClickCapture = useCallback((event: ReactMouseEvent<HTMLElement>) => {
    if (!swiped.current) return;
    swiped.current = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  return { onPointerDown, onClickCapture };
}
