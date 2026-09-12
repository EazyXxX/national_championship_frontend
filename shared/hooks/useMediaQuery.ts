"use client";

import { useCallback, useSyncExternalStore } from "react";

function subscribe(query: string, callback: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getSnapshot(query: string) {
  return window.matchMedia(query).matches;
}

function getServerSnapshot() {
  return false; // Значение по умолчанию для серверного рендеринга
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    useCallback(
      (callback: () => void) => subscribe(query, callback),
      [query]
    ),
    useCallback(() => getSnapshot(query), [query]),
    useCallback(() => getServerSnapshot(), [])
  );
}
