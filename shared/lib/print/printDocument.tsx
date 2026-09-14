"use client";

import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

async function waitForReady(
  container: HTMLElement,
  readySelector: string,
  onReady?: (container: HTMLElement) => Promise<void> | void,
): Promise<void> {
  for (let i = 0; i < 60; i++) {
    if (container.querySelector(readySelector)) {
      await onReady?.(container);
      await nextPaint();
      return;
    }
    await nextPaint();
  }
  throw new Error("print-not-ready");
}

/**
 * Переопределяет CSS-переменные темы (shared/config/globals.css, блок
 * `:root`) на печатном узле. Узел — потомок реального `<html>`, и при
 * включённой у пользователя тёмной теме переменные темы (--background,
 * --border и т.д.) без этого остались бы тёмными на печати.
 */
export const PRINT_LIGHT_THEME_VARS = `
  --background: oklch(0.95 0.003 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.42 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.88 0 0);
  --input: oklch(0.84 0 0);
  --ring: oklch(0.708 0 0);
`;

export type PrintDocumentOptions = {
  /** Печатаемый React-контент. */
  content: ReactNode;
  /** CSS для печатного узла (свои классы, `@page`, и т.д.). */
  css: string;
  /** Селектор, по появлению которого контент считается отрисованным. */
  readySelector: string;
  /** Доп. подготовка перед печатью (например, fitToPage — масштабирование). */
  onReady?: (container: HTMLElement) => Promise<void> | void;
};

/**
 * Печатает React-контент через системный диалог печати, оставаясь в ТЕКУЩЕМ
 * окне (без скрытого iframe).
 *
 * Раньше печать шла через `iframe.contentWindow.print()` — это ненадёжно
 * кросс-браузерно: на многих мобильных браузерах это не печатает содержимое
 * iframe, а печатает ВИДИМУЮ страницу целиком (то, что открыто в текущей
 * вкладке), плюс клонированные `<link rel="stylesheet">` могли не успеть
 * загрузиться до вызова печати. Здесь печатный узел — обычный элемент
 * текущего документа: он использует уже загруженные стили без клонирования
 * и гонок, а глобальное CSS-правило в globals.css прячет всё остальное
 * содержимое страницы только в печатной медиа (см. #app-print-root).
 */
export async function printDocument({
  content,
  css,
  readySelector,
  onReady,
}: PrintDocumentOptions): Promise<void> {
  if (typeof window === "undefined") return;

  const container = document.createElement("div");
  container.id = "app-print-root";
  document.body.appendChild(container);

  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  let root: Root | null = createRoot(container);
  try {
    root.render(content);
    await waitForReady(container, readySelector, onReady);

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.removeEventListener("afterprint", finish);
        resolve();
      };
      window.addEventListener("afterprint", finish);
      try {
        window.print();
      } catch {
        finish();
      }
      // Некоторые мобильные браузеры не присылают afterprint надёжно —
      // печать не должна повиснуть навсегда без очистки узла.
      setTimeout(finish, 5000);
    });
  } finally {
    root?.unmount();
    root = null;
    container.remove();
    style.remove();
  }
}
