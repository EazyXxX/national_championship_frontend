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

function matchesRoute(pathname: string, routes: readonly string[]): boolean {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function pageOwnsAuthCta(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return matchesRoute(pathname, PAGE_OWNED_AUTH_CTA);
}

/**
 * Экраны, где вход уже в процессе: баннер «Сессия завершена» там только мешает.
 *
 * Решение вынесено в чистую функцию рядом с `pageOwnsAuthCta`, потому что это
 * ровно тот же вопрос про маршрут — и его удобно проверить без рендера.
 */
const AUTH_FLOW_ROUTES = ["/account", "/verify-email"] as const;

export function hideSessionEndedBanner(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return matchesRoute(pathname, AUTH_FLOW_ROUTES);
}
