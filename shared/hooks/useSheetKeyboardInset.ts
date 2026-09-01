"use client";

import { useEffect } from "react";

const KEYBOARD_MIN = 80;

function isYandexBrowser() {
  return /YaBrowser|YaSearchBrowser|YaApp_/i.test(navigator.userAgent);
}

function isTextField(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  return (
    el.tagName === "INPUT" ||
    el.tagName === "TEXTAREA" ||
    el.tagName === "SELECT"
  );
}

function scrollPaneFor(el: HTMLElement): HTMLElement | null {
  const marked = el.closest<HTMLElement>("[data-sheet-scroll]");
  if (marked) return marked;

  let node: HTMLElement | null = el.parentElement;
  while (node && !node.matches('[data-slot="dialog-content"]')) {
    const y = getComputedStyle(node).overflowY;
    if (y === "auto" || y === "scroll") return node;
    node = node.parentElement;
  }
  return null;
}

function keyboardOcclusion(restInner: number): number {
  const vv = window.visualViewport;
  if (!vv) return 0;
  const visual = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  const fromRest = Math.max(0, restInner - vv.height - vv.offsetTop);
  return Math.max(visual, fromRest);
}

function ensureSpacer(pane: HTMLElement, height: number) {
  let spacer = pane.querySelector<HTMLElement>("[data-sheet-kb-spacer]");
  if (!spacer) {
    spacer = document.createElement("div");
    spacer.setAttribute("data-sheet-kb-spacer", "");
    spacer.setAttribute("aria-hidden", "true");
    pane.appendChild(spacer);
  }
  const next = `${Math.round(height)}px`;
  if (spacer.style.height !== next) {
    spacer.style.height = next;
    spacer.style.flexShrink = "0";
  }
}

function clearSpacers() {
  document.querySelectorAll("[data-sheet-kb-spacer]").forEach((node) => {
    node.remove();
  });
}

function clearKeyboardOpen() {
  document.querySelectorAll("[data-keyboard-open]").forEach((node) => {
    node.removeAttribute("data-keyboard-open");
  });
  document.querySelectorAll("[data-keyboard-open-yandex]").forEach((node) => {
    node.removeAttribute("data-keyboard-open-yandex");
  });
}

function pinYandexSheet(sheet: HTMLElement) {
  if (sheet.dataset.sheetKbPin != null) return;
  const top = Math.round(sheet.getBoundingClientRect().top);
  sheet.dataset.sheetKbPin = String(top);
  sheet.style.setProperty("top", `${top}px`, "important");
  sheet.style.setProperty("bottom", "auto", "important");
}

function unpinYandexSheets() {
  document.querySelectorAll("[data-sheet-kb-pin]").forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    node.style.removeProperty("top");
    node.style.removeProperty("bottom");
    delete node.dataset.sheetKbPin;
  });
}

function freezePageScroll() {
  if (window.scrollX !== 0 || window.scrollY !== 0) {
    window.scrollTo(0, 0);
  }
}

/** Scroll only as much as needed so the field sits above the keyboard. */
function revealInVisibleArea(pane: HTMLElement, field: HTMLElement) {
  const vv = window.visualViewport;
  const paneBox = pane.getBoundingClientRect();
  const fieldBox = field.getBoundingClientRect();
  const visTop = vv ? vv.offsetTop : 0;
  const visBottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
  const clipTop = Math.max(paneBox.top, visTop) + 12;
  const clipBottom = Math.min(paneBox.bottom, visBottom) - 24;
  if (clipBottom <= clipTop) return;

  if (fieldBox.bottom > clipBottom) {
    pane.scrollTop += fieldBox.bottom - clipBottom;
  }

  const next = field.getBoundingClientRect();
  if (next.top < clipTop) {
    pane.scrollTop -= clipTop - next.top;
  }
}

function sheetFromFocus(): HTMLElement | null {
  const active = document.activeElement;
  if (!isTextField(active)) return null;
  return active.closest('[data-slot="dialog-content"]');
}

function sheetFromNode(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  if (!isTextField(node)) return null;
  return node.closest('[data-slot="dialog-content"]');
}

/**
 * Hide footer while typing. Add just enough scroll room for lower fields,
 * then lift the field only until it clears the keyboard.
 */
export function useSheetKeyboardInset(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    const yandex = isYandexBrowser();
    let raf = 0;
    let blurTimer = 0;
    let focusTimer = 0;
    let clearTimer = 0;
    let restInner = window.innerHeight;
    let keyboardWasOpen = false;
    let openVisualHeight = 0;

    const restoreFooter = () => {
      clearSpacers();
      clearKeyboardOpen();
      if (yandex) unpinYandexSheets();
      if (keyboardOcclusion(restInner) < KEYBOARD_MIN) {
        restInner = window.innerHeight;
      }
      keyboardWasOpen = false;
      openVisualHeight = 0;
    };

    const revealYandexField = (field?: HTMLElement) => {
      const active = field ?? (isTextField(document.activeElement)
        ? document.activeElement
        : null);
      if (!active) return;
      const pane = scrollPaneFor(active);
      if (!pane) return;
      revealInVisibleArea(pane, active.parentElement ?? active);
    };

    const visualGrewBack = () => {
      const vv = window.visualViewport;
      if (!keyboardWasOpen || !vv || openVisualHeight <= 0) return false;
      return vv.height - openVisualHeight >= KEYBOARD_MIN;
    };

    const sync = () => {
      const sheet = sheetFromFocus();
      const active = document.activeElement;
      if (!sheet || !isTextField(active)) {
        restoreFooter();
        return;
      }

      const kb = keyboardOcclusion(restInner);
      const pane = scrollPaneFor(active);

      if (kb < KEYBOARD_MIN || visualGrewBack()) {
        if (keyboardWasOpen) {
          restoreFooter();
          return;
        }
        if (!yandex && pane) {
          revealInVisibleArea(pane, active.parentElement ?? active);
        }
        return;
      }

      keyboardWasOpen = true;
      openVisualHeight = window.visualViewport?.height ?? window.innerHeight;
      if (yandex) {
        pinYandexSheet(sheet);
        sheet.setAttribute("data-keyboard-open-yandex", "");
        freezePageScroll();
        return;
      }

      sheet.setAttribute("data-keyboard-open", "");
      if (!pane) return;

      const prev = pane.scrollTop;
      ensureSpacer(pane, kb);
      pane.scrollTop = prev;
      revealInVisibleArea(pane, active.parentElement ?? active);
    };

    const schedule = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        sync();
      });
    };

    const holdYandexSheet = (sheet: HTMLElement) => {
      pinYandexSheet(sheet);
      freezePageScroll();
    };

    const setYandexFooterHidden = (sheet: HTMLElement, hidden: boolean) => {
      if (hidden) {
        sheet.setAttribute("data-keyboard-open-yandex", "");
        keyboardWasOpen = true;
        openVisualHeight = window.visualViewport?.height ?? window.innerHeight;
        return;
      }
      sheet.removeAttribute("data-keyboard-open-yandex");
      keyboardWasOpen = false;
      openVisualHeight = 0;
    };

    const onPointerDownCapture = (event: Event) => {
      if (!yandex) return;
      const sheet = sheetFromNode(event.target);
      if (!sheet) return;
      holdYandexSheet(sheet);
      if (event.target instanceof HTMLElement) {
        revealYandexField(event.target);
      }
    };

    const onFocusIn = () => {
      window.clearTimeout(blurTimer);
      window.clearTimeout(focusTimer);
      window.clearTimeout(clearTimer);

      const sheet = sheetFromFocus();
      if (!sheet) return;

      if (yandex) {
        holdYandexSheet(sheet);
        revealYandexField();
        focusTimer = window.setTimeout(() => revealYandexField(), 280);
        return;
      }

      schedule();
      focusTimer = window.setTimeout(schedule, 300);
    };

    const onFocusOut = () => {
      window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (isTextField(document.activeElement) && sheetFromFocus()) return;
        restoreFooter();
      }, 80);
    };

    const onViewportResize = () => {
      if (yandex) freezePageScroll();

      if (!sheetFromFocus()) {
        window.clearTimeout(clearTimer);
        clearTimer = window.setTimeout(() => {
          if (keyboardOcclusion(restInner) < KEYBOARD_MIN) {
            restoreFooter();
          }
        }, 120);
        return;
      }

      if (yandex) {
        const sheet = sheetFromFocus();
        if (!sheet) return;
        holdYandexSheet(sheet);
        const kb = keyboardOcclusion(restInner);
        setYandexFooterHidden(
          sheet,
          kb >= KEYBOARD_MIN && !visualGrewBack(),
        );
        revealYandexField();
        return;
      }

      schedule();
    };

    const onViewportScroll = () => {
      if (yandex) {
        freezePageScroll();
        return;
      }
      onViewportResize();
    };

    document.addEventListener("touchstart", onPointerDownCapture, {
      capture: true,
      passive: true,
    });
    document.addEventListener("pointerdown", onPointerDownCapture, {
      capture: true,
    });
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    window.visualViewport?.addEventListener("resize", onViewportResize);
    window.visualViewport?.addEventListener("scroll", onViewportScroll);

    return () => {
      window.clearTimeout(blurTimer);
      window.clearTimeout(focusTimer);
      window.clearTimeout(clearTimer);
      window.cancelAnimationFrame(raf);
      document.removeEventListener("touchstart", onPointerDownCapture, true);
      document.removeEventListener("pointerdown", onPointerDownCapture, true);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      window.visualViewport?.removeEventListener("resize", onViewportResize);
      window.visualViewport?.removeEventListener("scroll", onViewportScroll);
      restoreFooter();
    };
  }, [enabled]);
}
