"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const CROSSFADE_MS = 500;

export const CROSSFADE_CLASS =
  "transition-opacity duration-500 ease-in-out";

export function useCrossfadeSrc(src: string) {
  const [base, setBase] = useState(src);
  const [incoming, setIncoming] = useState<string | null>(null);
  const [showIncoming, setShowIncoming] = useState(false);
  const incomingRef = useRef<string | null>(null);
  incomingRef.current = incoming;

  useEffect(() => {
    if (src === base) {
      if (incoming !== null) {
        setIncoming(null);
        setShowIncoming(false);
      }
      return;
    }
    if (src === incoming) return;
    setIncoming(src);
    setShowIncoming(false);
  }, [src, base, incoming]);

  const onIncomingReady = useCallback(() => {
    if (!incomingRef.current) return;
    window.requestAnimationFrame(() => setShowIncoming(true));
  }, []);

  useEffect(() => {
    if (!showIncoming || !incoming) return;
    const timer = window.setTimeout(() => {
      setBase(incoming);
      setIncoming(null);
      setShowIncoming(false);
    }, CROSSFADE_MS);
    return () => window.clearTimeout(timer);
  }, [showIncoming, incoming]);

  return { base, incoming, showIncoming, onIncomingReady };
}
