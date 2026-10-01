/**
 * Маршруты, где CTA входа/кабинета принадлежит странице: подтверждение почты,
 * смена пароля и кабинет. На них шапка свой CTA не рендерит — действие остаётся
 * одним; сам вход живёт в AuthModal.
 */
const PAGE_OWNED_AUTH_CTA = [
  "/account",
  "/verify-email",
  "/reset-password",
] as const;

export function pageOwnsAuthCta(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return PAGE_OWNED_AUTH_CTA.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}
