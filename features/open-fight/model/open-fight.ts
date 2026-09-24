import { setAppFullscreen } from "@/shared/hooks/useDocumentFullscreen";
import { showNavigationVeil } from "@/shared/ui/navigation-veil";

/** Ниже этой ширины админ-обвязка мобильная — бой открываем оверлеем. */
export const FIGHT_DESK_OVERLAY_MAX_WIDTH = 1023;

/** Ссылка на экран боя: оверлеем (модалкой) или обычной страницей. */
export function fightDeskHref(
  eventId: string,
  fightId: string,
  overlay: boolean,
): string {
  const base = `/admin/${eventId}/fights/${fightId}`;
  return overlay ? `${base}?fullscreen=1` : base;
}

/** Открывать бой оверлеем сразу, без промежуточной страницы с обвязкой? */
export function isOverlayFightViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(`(max-width: ${FIGHT_DESK_OVERLAY_MAX_WIDTH}px)`)
    .matches;
}

/**
 * Полный экран для судейства.
 *
 * Вызывать только из обработчика тапа: Fullscreen API браузер разрешает лишь
 * в жесте пользователя, а после перерисовки на экране боя жест уже «остыл».
 * Сам фуллскрин живёт на уровне документа, поэтому переход на бой его не
 * теряет. Если браузер фуллскрин не умеет (iOS), остаётся полноэкранная
 * раскладка самого приложения.
 *
 * Ориентацию здесь сознательно не фиксируем: `screen.orientation.lock(
 * "landscape")` на телефоне в портрете переворачивал экран прямо во время
 * открытия боя, и судья терял уже начатую раскладку. Портрет и альбом — обе
 * раскладки рабочие и выбираются самим пользователем.
 */
export function requestImmersiveFightView(): void {
  if (typeof document === "undefined") return;

  try {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
  } catch {
    /* документа нет в полноэкранном API */
  }
}

/**
 * Подготовить приложение к открытию боя оверлеем.
 *
 * Вызывать из обработчика тапа. Раскладка помечается полноэкранной сразу, ещё
 * до перерисовки нового маршрута: иначе админ-обвязка (шапка, сайдбар) успевала
 * отрисоваться вместе с экраном боя, и он выглядел обычной страницей. Нативный
 * фуллскрин просим здесь же, пока жест пользователя «горячий» — после
 * перерисовки браузер запрос отклоняет.
 */
export function prepareFightDeskOverlay(): void {
  setAppFullscreen(true);
  requestImmersiveFightView();
}

/** Открыть бой из списка: на мобильных — сразу оверлеем во весь экран. */
export function openFightDesk(
  router: { push: (href: string) => void },
  eventId: string,
  fightId: string,
): void {
  // Порядок критичен для телефонов: заморозка скролла + шторка — СТРОГО
  // первыми действиями тапа. Сворачивание обвязки (setAppFullscreen) и вход
  // в нативный фуллскрин меняют вьюпорт (прячется URL-бар, пересчитывается
  // высота) — всё это должно начаться уже под непрозрачной шторкой на
  // зафиксированной странице, иначе 1–2 кадра с прыжком успевают
  // отрисоваться до шторки. На iOS после requestFullscreen страница
  // дополнительно «подпрыгивает» — заморозка это тоже гасит.
  showNavigationVeil({ lockScroll: true });
  const overlay = isOverlayFightViewport();
  if (overlay) prepareFightDeskOverlay();
  router.push(fightDeskHref(eventId, fightId, overlay));
}
