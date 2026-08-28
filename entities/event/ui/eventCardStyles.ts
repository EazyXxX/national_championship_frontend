export const EVENT_CARD_SIZE_CLASS = "h-full w-full sm:max-w-72";

const EVENT_SURFACE_CHROME_CLASS =
  "border border-[var(--card-border)] text-card-foreground shadow-[0px_2px_6px_rgba(0,0,0,0.08)] dark:border-white/10 dark:shadow-[0px_2px_8px_rgba(0,0,0,0.35)]";

export const EVENT_SURFACE_CLASS = `${EVENT_SURFACE_CHROME_CLASS} bg-gradient-to-b from-[var(--card-background)] to-[var(--gradient-card-background)]`;

export const EVENT_PAGE_SURFACE_CLASS = `${EVENT_SURFACE_CHROME_CLASS} bg-gradient-to-b from-[var(--event-page-surface)] to-[var(--event-page-surface-end)]`;

export const EVENT_PAGE_ROW_CLASS =
  "rounded-lg bg-[var(--event-row)] transition-colors hover:bg-[var(--event-row-hover)]";

export const EVENT_CARD_SHELL_CLASS =
  `h-full w-full gap-0 overflow-hidden ${EVENT_SURFACE_CLASS} py-0 transition-[box-shadow,border-color] duration-200 hover:shadow-[0px_4px_12px_rgba(0,0,0,0.12)] dark:hover:border-white/18 dark:hover:shadow-[0px_8px_24px_rgba(0,0,0,0.5)]`;

export const EVENT_CARD_MEDIA_FRAME_CLASS =
  "aspect-[600/373] w-full rounded-lg";

export const EVENT_CARD_BODY_CLASS = "flex min-h-0 flex-1 flex-col px-1 pt-3";

export const EVENT_CARD_TITLE_CLASS =
  "mb-3 line-clamp-2 min-h-[2.75rem] text-base font-semibold leading-snug text-foreground";

export const EVENT_CARD_META_CLASS =
  "mt-auto flex min-h-[4.75rem] flex-col gap-1.5 border-t border-foreground/15 pt-2.5 text-sm leading-snug text-foreground/80";
