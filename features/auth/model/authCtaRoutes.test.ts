import { describe, expect, it } from "vitest";

import { hideSessionEndedBanner, pageOwnsAuthCta } from "./authCtaRoutes";

describe("pageOwnsAuthCta", () => {
  it("экраны результата auth и кабинет держат CTA сами", () => {
    expect(pageOwnsAuthCta("/account")).toBe(true);
    expect(pageOwnsAuthCta("/account/")).toBe(true);
    expect(pageOwnsAuthCta("/verify-email")).toBe(true);
    expect(pageOwnsAuthCta("/reset-password")).toBe(true);
  });

  it("остальные маршруты остаются за CTA шапки", () => {
    expect(pageOwnsAuthCta("/")).toBe(false);
    expect(pageOwnsAuthCta("/events/e1")).toBe(false);
    expect(pageOwnsAuthCta("/admin")).toBe(false);
    expect(pageOwnsAuthCta("/legal")).toBe(false);
    expect(pageOwnsAuthCta(null)).toBe(false);
    expect(pageOwnsAuthCta(undefined)).toBe(false);
  });
});

describe("hideSessionEndedBanner", () => {
  it("скрывает баннер там, где вход уже идёт", () => {
    expect(hideSessionEndedBanner("/account")).toBe(true);
    expect(hideSessionEndedBanner("/account/security")).toBe(true);
    expect(hideSessionEndedBanner("/verify-email")).toBe(true);
  });

  it("на остальных маршрутах баннер нужен", () => {
    expect(hideSessionEndedBanner("/")).toBe(false);
    expect(hideSessionEndedBanner("/schedule")).toBe(false);
    expect(hideSessionEndedBanner("/reset-password")).toBe(false);
    expect(hideSessionEndedBanner(null)).toBe(false);
    expect(hideSessionEndedBanner(undefined)).toBe(false);
  });
});
