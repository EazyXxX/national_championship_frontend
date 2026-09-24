"use client";

import { useSyncExternalStore } from "react";

let appFullscreen = false;
const appListeners = new Set<() => void>();

function emitApp() {
  appListeners.forEach((listener) => listener());
}

/** Immediate app layout flag (does not wait for URL / router). */
export function setAppFullscreen(next: boolean) {
  if (appFullscreen === next) return;
  appFullscreen = next;
  emitApp();
}

function subscribeDocument(onStoreChange: () => void) {
  document.addEventListener("fullscreenchange", onStoreChange);
  return () => document.removeEventListener("fullscreenchange", onStoreChange);
}

function getDocumentSnapshot() {
  return Boolean(document.fullscreenElement);
}

/** Tracks native Fullscreen API state without waiting for a URL sync. */
export function useDocumentFullscreen(): boolean {
  return useSyncExternalStore(
    subscribeDocument,
    getDocumentSnapshot,
    () => false,
  );
}

function subscribeAppLayout(onStoreChange: () => void) {
  appListeners.add(onStoreChange);
  const onFs = () => {
    // Esc / browser exit: drop layout flag in the same tick as native exit.
    if (!document.fullscreenElement && appFullscreen) {
      appFullscreen = false;
      emitApp();
      return;
    }
    onStoreChange();
  };
  document.addEventListener("fullscreenchange", onFs);
  return () => {
    appListeners.delete(onStoreChange);
    document.removeEventListener("fullscreenchange", onFs);
  };
}

function getAppLayoutSnapshot() {
  return appFullscreen;
}

/**
 * Fullscreen chrome/layout for the fight desk.
 * Driven by an immediate app flag — not by the URL — so exit does not wait
 * for router.replace to clear ?fullscreen=1.
 */
export function useAppFullscreenLayout(): boolean {
  return useSyncExternalStore(
    subscribeAppLayout,
    getAppLayoutSnapshot,
    () => false,
  );
}
