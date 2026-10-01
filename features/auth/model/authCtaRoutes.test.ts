import { describe, expect, it } from "vitest";

import { pageOwnsAuthCta } from "./authCtaRoutes";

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
