import "@testing-library/jest-dom/vitest";

// jsdom не реализует ResizeObserver, а Radix Checkbox (use-size) падает без
// него при монтировании. Ленивый стаб: тестам размеры не нужны.
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver =
    ResizeObserverStub as unknown as typeof ResizeObserver;
}

// Radix предупреждает в консоль на каждый диалог без Description — это шум
// сторонней библиотеки, а не наш код.
const RADIX_NOISE = /Description|aria-describedby/;
const originalWarn = console.warn;

console.warn = (...args: unknown[]) => {
  if (RADIX_NOISE.test(String(args[0]))) return;
  originalWarn(...args);
};

// Ошибки, которые тест вызывает сам (отказ мутации), проверяются утверждениями,
// а не логом.
console.error = () => {};

