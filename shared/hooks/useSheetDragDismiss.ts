"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";

const DISMISS_PX = 96;

type GrabProps = {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
};

export function useSheetDragDismiss(options: {
  enabled: boolean;
  onDismiss: () => void;
}) {
  const { enabled, onDismiss } = options;
  const startY = useRef(0);
  const dragging = useRef(false);
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const reset = useCallback(() => {
    dragging.current = false;
    setIsDragging(false);
    setOffset(0);
  }, []);

  useEffect(() => {
    if (!enabled) reset();
  }, [enabled, reset]);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) return;
      dragging.current = true;
      startY.current = event.clientY;
      setIsDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [enabled],
  );

  const onPointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (!dragging.current) return;
    setOffset(Math.max(0, event.clientY - startY.current));
  }, []);

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!dragging.current) return;
      const dy = Math.max(0, event.clientY - startY.current);
      dragging.current = false;
      setIsDragging(false);
      if (dy >= DISMISS_PX) {
        onDismiss();
        setOffset(0);
        return;
      }
      setOffset(0);
    },
    [onDismiss],
  );

  const grabProps: GrabProps = {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
  };

  const sheetStyle: CSSProperties | undefined =
    enabled && offset > 0
      ? { translate: `0 ${offset}px`, transition: "none" }
      : isDragging
        ? { transition: "none" }
        : undefined;

  return {
    isDragging,
    sheetStyle,
    grabProps,
  };
}
