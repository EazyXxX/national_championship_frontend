"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";

const DISMISS_PX = 96;
const CLOSE_MS = 280;
const SNAP_MS = 200;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

type GrabProps = {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
};

export function useSheetDragDismiss(options: {
  enabled: boolean;
  onDismiss: () => void;
}) {
  const { enabled, onDismiss } = options;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const startY = useRef(0);
  const dragging = useRef(false);
  const pointerId = useRef<number | null>(null);
  const closeTimer = useRef(0);
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const reset = useCallback(() => {
    dragging.current = false;
    pointerId.current = null;
    window.clearTimeout(closeTimer.current);
    setIsDragging(false);
    setOffset(0);
    setIsClosing(false);
  }, []);

  useEffect(() => {
    if (!enabled) reset();
  }, [enabled, reset]);

  useEffect(
    () => () => {
      window.clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!isDragging) return;

    const onMove = (event: PointerEvent) => {
      if (!dragging.current) return;
      if (pointerId.current !== null && event.pointerId !== pointerId.current) {
        return;
      }
      setOffset(Math.max(0, event.clientY - startY.current));
    };

    const onUp = (event: PointerEvent) => {
      if (!dragging.current) return;
      if (pointerId.current !== null && event.pointerId !== pointerId.current) {
        return;
      }
      const dy = Math.max(0, event.clientY - startY.current);
      const captured = event.target;
      if (captured instanceof Element && pointerId.current !== null) {
        try {
          captured.releasePointerCapture(pointerId.current);
        } catch {
          /* already released */
        }
      }
      dragging.current = false;
      pointerId.current = null;
      setIsDragging(false);
      if (dy >= DISMISS_PX) {
        setIsClosing(true);
        requestAnimationFrame(() => setOffset(window.innerHeight));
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
  }, [isDragging]);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0 || isClosing) return;
      dragging.current = true;
      pointerId.current = event.pointerId;
      startY.current = event.clientY;
      setIsDragging(true);
      setOffset(0);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    [enabled, isClosing],
  );

  const grabProps: GrabProps = { onPointerDown };

  const sheetStyle: CSSProperties | undefined =
    !enabled || (!isDragging && !isClosing && offset === 0)
      ? undefined
      : {
          transform: `translate3d(0, ${offset}px, 0)`,
          transition: isDragging
            ? "none"
            : `transform ${isClosing ? CLOSE_MS : SNAP_MS}ms ${EASE}`,
        };

  return {
    isDragging,
    isClosing,
    sheetStyle,
    grabProps,
  };
}
