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
