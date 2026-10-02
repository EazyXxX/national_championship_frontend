"use client";

/**
 * Переходная шторка между экранами судейства и разделами админки.
 *
 * Задача: пользователь не должен видеть кадры переразметки между тапом и
 * готовностью целевого экрана — уход админ-обвязки при открытии пульта,
 * «голый» кадр списка при закрытии, скелетоны и прыжки скролла при переходах
 * между разделами. Оверлей ставится синхронно в обработчике тапа (или эффекте
 * на смену pathname) и снимается, когда экран-получатель готов показать
 * контент.
 *
 * Синхронность обязательна: если показать шторку через state/effect, она
 * появится после кадра с «прыжком» раскладки — уже слишком поздно. Поэтому
 * DOM-узел создаётся прямо здесь, а не компонентом.
 *
 * Тайминги:
 * - Минимальное время показа (MIN_SHOW_MS): при быстрых данных шторка не
 *   «стробит» (мелькание на полсекунды раздражает сильнее, чем пауза).
 * - Растворение FADE_MS: мягкая смена вместо резкого выключания.
 * - Удержание (hold/release): экран-получатель держит шторку, пока грузятся
 *   его данные; hide в этот момент откладывается до release.
 * - Страховка: если целевой экран не смонтируется или завис (редирект, ошибка
 *   роутера, забытый hold), шторка снимается сама через VEIL_FAILSAFE_MS —
 *   таймер один, каждый показ его перезапускает.
 *
 * Цвет — var(--background): шторка неотличима от фона страницы в обеих темах.
 * Скрываем от скринридеров (aria-hidden + inert), фокус не перехватываем:
 * шторка живёт сотни миллисекунд.
 */

const VEIL_ID = "navigation-veil";

/** Минимальное время показа: короче — и шторка начинает стробить. */
const MIN_SHOW_MS = 280;

/** Длительность растворения при снятии. */
const FADE_MS = 180;

/** Сколько шторка живёт без явного снятия экраном-получателем. */
const VEIL_FAILSAFE_MS = 4000;

/** Наполнитель шторки: мягкий индикатор ожидания, кадр не выглядит «замершим». */
const VEIL_INNER_HTML =
  '<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)">' +
  '<div style="width:40px;height:40px;border-radius:9999px;' +
  "border:3px solid color-mix(in oklab, var(--foreground) 15%, transparent);" +
  'border-top-color: var(--foreground);animation:nveil-spin 0.8s linear infinite">' +
  "</div></div>" +
  "<style>@keyframes nveil-spin{to{transform:rotate(360deg)}}</style>";

let veilEl: HTMLDivElement | null = null;

/**
 * Блокировка скролла на время перехода (position: fixed с компенсацией
 * смещения — классическая iOS-безопасная заморозка). Убирает ВСЕ дёргания:
 * momentum-инерцию тапа, фокусный скролл кнопки, схлопывание высоты при
 * уходе обвязки и подгонку вьюпорта при входе в нативный фуллскрин — всё это
 * физически не может сдвинуть страницу, пока тело зафиксировано.
 */
let scrollLocked = false;
let savedScrollY = 0;

function freezeBodyScroll(): void {
  if (scrollLocked || typeof document === "undefined") return;
  scrollLocked = true;
  savedScrollY = window.scrollY;
  const body = document.body;
  const html = document.documentElement;
  body.style.position = "fixed";
  body.style.top = `-${savedScrollY}px`;
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = "100%";
  // На телефонах резиновый оттяг (rubber-band) и pull-to-refresh работают
  // даже на зафиксированной странице: html с overflow hidden их гасит,
  // иначе визуальный сдвиг начинается ещё до постановки шторки.
  html.style.overflow = "hidden";
}

function thawBodyScroll(restoreY: number): void {
  if (!scrollLocked || typeof document === "undefined") return;
  scrollLocked = false;
  const body = document.body;
  const html = document.documentElement;
  body.style.position = "";
  body.style.top = "";
  body.style.left = "";
  body.style.right = "";
  body.style.width = "";
  html.style.overflow = "";
  window.scrollTo(0, restoreY);
}

/** Сколько экранов-получателей сейчас держат шторку (данные ещё грузятся). */
let holdCount = 0;

/** hide() вызвали во время удержания — исполнить после release. */
let pendingHide = false;

/** performance.now() последнего показа — для минимального времени показа. */
let shownAt = 0;

let failsafeTimer: number | null = null;
let minShowTimer: number | null = null;

function clearTimers(): void {
  if (failsafeTimer !== null) {
    window.clearTimeout(failsafeTimer);
    failsafeTimer = null;
  }
  if (minShowTimer !== null) {
    window.clearTimeout(minShowTimer);
    minShowTimer = null;
  }
}

/**
 * Страховка: шторка не имеет права пережить VEIL_FAILSAFE_MS после показа.
 *
 * Переставляется и при отложенном снятии (см. executeHide): без этого удержание,
 * пришедшее в момент растворения, оставляло шторку поверх экрана вообще без
 * таймеров — «лоадер», который не уходит ни сам, ни по переходу.
 */
function armFailsafe(): void {
  if (failsafeTimer !== null) window.clearTimeout(failsafeTimer);
  failsafeTimer = window.setTimeout(() => {
    failsafeTimer = null;
    // Страховка сильнее удержаний: зависший hold не должен заморозить экран.
    holdCount = 0;
    executeHide();
  }, VEIL_FAILSAFE_MS);
}

function ensureVeil(): HTMLDivElement {
  if (veilEl && veilEl.isConnected) return veilEl;

  // Осиротевший узел прошлой сессии модуля (HMR в dev, зависшее растворение)
  // не должен оставаться поверх экрана — убираем и создаём свежий.
  document.getElementById(VEIL_ID)?.remove();

  const el = document.createElement("div");
  el.id = VEIL_ID;
  el.setAttribute("aria-hidden", "true");
  try {
    (el as HTMLDivElement & { inert: boolean }).inert = true;
  } catch {
    /* старые браузеры: атрибута нет — не критично */
  }
  Object.assign(el.style, {
    position: "fixed",
    inset: "0",
    zIndex: "10000",
    backgroundColor: "var(--background)",
    pointerEvents: "auto",
    // Телефонные жесты по шторке не должны ни скроллить замороженную
    // страницу, ни тянуть pull-to-refresh / rubber-band в момент перехода.
    touchAction: "none",
    overscrollBehavior: "contain",
  } satisfies Partial<CSSStyleDeclaration>);
  el.innerHTML = VEIL_INNER_HTML;
  document.body.appendChild(el);

  veilEl = el;
  return el;
}

function executeHide(): void {
  pendingHide = false;
  clearTimers();
  if (!veilEl || !veilEl.isConnected) {
    veilEl = null;
    return;
  }

  // Минимальное время показа: не даём шторке мелькнуть на быстрых данных.
  const wait = Math.max(0, MIN_SHOW_MS - (performance.now() - shownAt));
  minShowTimer = window.setTimeout(() => {
    minShowTimer = null;
    // Перепроверяем удержание: hide мог прийти в момент между сменой маршрута
    // и монтированием экрана-получателя (эффект на pathname срабатывает раньше
    // эффектов нового экрана) — тогда держим до release. ВАЖНО: до этого
    // момента страница остаётся замороженной — ранняя разморозка (эффект
    // pathname зовёт hide через десятки мс после тапа) давала видимый прыжок
    // на телефоне: инерция скролла ещё жива, а шторка ещё не отрисована.
    if (holdCount > 0) {
      pendingHide = true;
      // Снятие отложено до release, но страховку возвращаем: иначе зависшее
      // удержание (или ошибка на экране-получателе) оставляло шторку навсегда.
      armFailsafe();
      return;
    }
    // Разморозка ровно в кадр старта растворения: переход «вперёд» открывает
    // экран сверху (scrollTo(0)); «назад» уже разморожен в showNavigationVeil
    // с возвратом сохранённой позиции. Всё — под ещё непрозрачной шторкой.
    if (scrollLocked) thawBodyScroll(0);
    const el = veilEl;
    veilEl = null;
    if (!el) return;
    el.style.pointerEvents = "none";
    el.style.transition = `opacity ${FADE_MS}ms ease-out`;
    // Форс-рефлоу фиксирует непрозрачный кадр до смены opacity — иначе браузер
    // свернул бы оба изменения в один кадр без анимации. В отличие от варианта
    // с rAF работает и в фоновой вкладке: там rAF заморожен, и шторка навсегда
    // оставалась бы непрозрачной поверх экрана.
    void el.offsetWidth;
    el.style.opacity = "0";
    // Удаляем именно захваченный узел: повторный показ создаёт новый, так что
    // растворение старого ничего не ломает.
    window.setTimeout(() => {
      if (el.isConnected) el.remove();
    }, FADE_MS + 20);
  }, wait);
}

/**
 * Показать шторку синхронно — вызывать из обработчика тапа/эффекта перехода.
 *
 * lockScroll: заморозить страницу на текущей позиции до готовности целевого
 * экрана (переходы «вперёд»: тап «Судить», ссылка внутри админки). Вызывать
 * ПЕРВЫМ действием тапа, до любых изменений раскладки — иначе кадр с прыжком
 * успевает отрисоваться до шторки. На снятии страница возвращается наверх
 * (переход вперёд всегда открывает экран сверху).
 *
 * Без lockScroll (переход «назад», closeDesk): если блокировка ещё активна с
 * перехода «вперёд» — снять её и вернуть страницу на сохранённую позицию
 * списка; иначе ничего не блокировать: позицию при возврате восстанавливает
 * scroll restoration браузера под непрозрачной шторкой.
 */
export function showNavigationVeil(
  options: { lockScroll?: boolean } = {},
): void {
  if (typeof document === "undefined") return;

  const el = ensureVeil();
  const lockScroll = options.lockScroll ?? false;
  if (scrollLocked && !lockScroll) thawBodyScroll(savedScrollY);
  if (lockScroll && !scrollLocked) freezeBodyScroll();

  // Новый переход: удержания и отложенные снятия прошлого — отменить.
  holdCount = 0;
  pendingHide = false;
  shownAt = performance.now();
  // Узел от прошлого перехода мог остаться растворённым: вернуть непрозрачность
  // мгновенно, без анимации — иначе проявление вскрыло бы кадр переразметки.
  el.style.transition = "";
  el.style.pointerEvents = "auto";
  el.style.opacity = "1";

  clearTimers();
  armFailsafe();
}

/**
 * Снять шторку. Если экран-получатель держит её (hold), снятие откладывается
 * до release. Идемпотентна и безопасна, если шторки нет.
 */
export function hideNavigationVeil(): void {
  if (typeof document === "undefined") return;

  if (holdCount > 0) {
    pendingHide = true;
    return;
  }
  executeHide();
}

/**
 * Экран-получатель держит шторку, пока грузятся его данные (вызывать при
 * монтировании/загрузке). Безопасно и без видимой шторки: счётчик всё равно
 * сбросится следующим showNavigationVeil().
 */
export function holdNavigationVeil(): void {
  holdCount += 1;
}

/** Отпустить удержание; если снятие ждало — исполнить его. */
export function releaseNavigationVeil(): void {
  if (holdCount > 0) holdCount -= 1;
  if (holdCount === 0 && pendingHide) executeHide();
}

/** Видима ли шторка прямо сейчас (для решений «показывать ли повторно»). */
export function isNavigationVeilVisible(): boolean {
  return Boolean(veilEl && veilEl.isConnected);
}

/** Держит ли шторку хоть один экран-получатель. */
export function isNavigationVeilHeld(): boolean {
  return holdCount > 0;
}
