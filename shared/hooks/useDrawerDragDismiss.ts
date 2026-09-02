"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";

const LOCK_PX = 12;
const DISMISS_PX = 88;
const CLOSE_MS = 280;
const SNAP_MS = 200;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

export function useDrawerDragDismiss(options: {
  enabled: boolean;
  onDismiss: () => void;
}) {
  const { enabled, onDismiss } = options;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const panelRef = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const startY = useRef(0);
  const pending = useRef(false);
  const dragging = useRef(false);
  const pointerId = useRef<number | null>(null);
  const closeTimer = useRef(0);
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const reset = useCallback(() => {
    pending.current = false;
    dragging.current = false;
    pointerId.current = null;
    window.clearTimeout(closeTimer.current);
    setIsDragging(false);
    setOffset(0);
    setIsClosing(false);
  }, []);

  useEffect(() => {
    if (!enabled) {
      const timer = window.setTimeout(reset, CLOSE_MS);
      return () => window.clearTimeout(timer);
    }
  }, [enabled, reset]);

  useEffect(
    () => () => {
      window.clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!enabled || isClosing) return;

    const onMove = (event: PointerEvent) => {
      if (pointerId.current !== null && event.pointerId !== pointerId.current) {
        return;
      }
      if (!pending.current && !dragging.current) return;

      const dx = event.clientX - startX.current;
      const dy = event.clientY - startY.current;

      if (!dragging.current) {
        if (Math.abs(dy) > LOCK_PX && Math.abs(dy) > dx) {
          pending.current = false;
          pointerId.current = null;
          return;
        }
        if (dx <= LOCK_PX || dx < Math.abs(dy)) return;
        dragging.current = true;
        pending.current = false;
        setIsDragging(true);
        panelRef.current?.setPointerCapture?.(event.pointerId);
      }

      setOffset(Math.max(0, dx));
    };

    const onUp = (event: PointerEvent) => {
      if (pointerId.current !== null && event.pointerId !== pointerId.current) {
        return;
      }
      if (!pending.current && !dragging.current) return;

      const dx = Math.max(0, event.clientX - startX.current);
      const wasDragging = dragging.current;
      const captured = panelRef.current;
      if (captured && pointerId.current !== null) {
        try {
          captured.releasePointerCapture(pointerId.current);
        } catch {
          /* already released */
        }
      }

      pending.current = false;
      dragging.current = false;
      pointerId.current = null;
      setIsDragging(false);

      if (!wasDragging) return;

      const width = panelRef.current?.offsetWidth ?? 320;
      if (dx >= Math.min(DISMISS_PX, width * 0.3)) {
        setIsClosing(true);
        requestAnimationFrame(() => setOffset(width));
        closeTimer.current = window.setTimeout(() => {
          onDismissRef.current();
        }, CLOSE_MS);
        return;
      }
      requestAnimationFrame(() => setOffset(0));
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [enabled, isClosing]);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0 || isClosing) return;
      pending.current = true;
      dragging.current = false;
      pointerId.current = event.pointerId;
      startX.current = event.clientX;
      startY.current = event.clientY;
    },
    [enabled, isClosing],
  );

  const sheetStyle: CSSProperties | undefined =
    !isDragging && !isClosing && offset === 0
      ? undefined
      : {
          transform: `translate3d(${offset}px, 0, 0)`,
          transition: isDragging
            ? "none"
            : `transform ${isClosing ? CLOSE_MS : SNAP_MS}ms ${EASE}`,
        };

  const width = panelRef.current?.offsetWidth ?? 320;
  const progress = Math.min(1, offset / width);
  const overlayStyle: CSSProperties | undefined =
    !isDragging && !isClosing && offset === 0
      ? undefined
      : {
          opacity: 1 - progress,
          animation: "none",
          transition: isDragging
            ? "none"
            : `opacity ${isClosing ? CLOSE_MS : SNAP_MS}ms ${EASE}`,
        };

  return {
    panelRef,
    onPointerDown,
    sheetStyle,
    overlayStyle,
    isDragging,
    isClosing,
  };
}
