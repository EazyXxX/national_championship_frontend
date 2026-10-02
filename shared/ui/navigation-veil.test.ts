import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Переходная шторка — DOM-узел с модульным состоянием, поэтому каждый тест
 * перечитывает модуль заново (`vi.resetModules`), иначе удержания и таймеры
 * протекают между случаями.
 */
const VEIL_ID = "navigation-veil";
/** Больше внутреннего минимума показа (280 мс) и растворения (180 мс). */
const PAST_ANIMATION_MS = 800;
/** Больше страховочного таймаута (4 с). */
const PAST_FAILSAFE_MS = 6000;

async function loadVeil() {
  vi.resetModules();
  return import("./navigation-veil");
}

function veilInDom(): boolean {
  return Boolean(document.getElementById(VEIL_ID));
}

describe("переходная шторка", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.getElementById(VEIL_ID)?.remove();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.getElementById(VEIL_ID)?.remove();
  });

  it("снимается сама, если экран-получатель её так и не снял", async () => {
    const veil = await loadVeil();

    veil.showNavigationVeil({ lockScroll: true });
    expect(veilInDom()).toBe(true);

    vi.advanceTimersByTime(PAST_FAILSAFE_MS + PAST_ANIMATION_MS);
    expect(veilInDom()).toBe(false);
  });

  it("зависшее удержание не оставляет шторку поверх экрана", async () => {
    const veil = await loadVeil();

    veil.showNavigationVeil();
    veil.holdNavigationVeil(); // экран-получатель грузит данные
    veil.hideNavigationVeil(); // смена маршрута: снятие отложено до release

    vi.advanceTimersByTime(PAST_FAILSAFE_MS + PAST_ANIMATION_MS);
    expect(veilInDom()).toBe(false);
  });

  it("удержание, пришедшее в момент растворения, не вешает шторку навсегда", async () => {
    const veil = await loadVeil();

    veil.showNavigationVeil();
    veil.holdNavigationVeil(); // A: грузится раздел, куда перешли
    veil.hideNavigationVeil(); // снятие отложено
    veil.releaseNavigationVeil(); // A готов — растворение началось
    veil.holdNavigationVeil(); // B тут же начал грузиться

    // Окно минимального показа прошло: B держит, шторка обязана быть на месте.
    vi.advanceTimersByTime(PAST_ANIMATION_MS);
    expect(veilInDom()).toBe(true);

    // B так и не отпустил: страховка обязана снять шторку, а не оставить её
    // висеть без единого таймера (так экран со спиннером переживал переход).
    vi.advanceTimersByTime(PAST_FAILSAFE_MS + PAST_ANIMATION_MS);
    expect(veilInDom()).toBe(false);
  });

  it("release снимает отложенную шторку сразу после минимального показа", async () => {
    const veil = await loadVeil();

    veil.showNavigationVeil();
    veil.holdNavigationVeil();
    veil.hideNavigationVeil();
    expect(veilInDom()).toBe(true);

    veil.releaseNavigationVeil();
    vi.advanceTimersByTime(PAST_ANIMATION_MS);
    expect(veilInDom()).toBe(false);
  });

  it("снятие без показа ничего не ломает", async () => {
    const veil = await loadVeil();

    expect(() => veil.hideNavigationVeil()).not.toThrow();
    expect(() => veil.releaseNavigationVeil()).not.toThrow();
    expect(veilInDom()).toBe(false);
  });
});
