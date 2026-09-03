export type EventStatus =
  | "draft"
  | "registration"
  | "active"
  | "finished"
  | "cancelled"
  | "archived";

export type EventStatusSource = {
  isOver?: boolean;
  archivedAt?: string | null;
  cancelledAt?: string | null;
  canDelete?: boolean;
  canCancel?: boolean;
  hasBrackets?: boolean;
};

export function getEventStatus(event: EventStatusSource): EventStatus {
  if (event.cancelledAt) return "cancelled";
  if (event.archivedAt) return "archived";
  if (event.isOver) return "finished";
  if (event.hasBrackets === true) return "active";
  if (event.canDelete === true) return "draft";
  return "registration";
}

/** Only lifecycle milestones are shown as a badge — not draft/open registration. */
export function isVisibleEventStatus(
  status: EventStatus,
): status is "active" | "finished" | "cancelled" | "archived" {
  return (
    status === "active" ||
    status === "finished" ||
    status === "cancelled" ||
    status === "archived"
  );
}

export const EVENT_STATUS_LABEL: Record<
  "active" | "finished" | "cancelled" | "archived",
  string
> = {
  active: "Идёт",
  finished: "Завершено",
  cancelled: "Отменено",
  archived: "В архиве",
};

export const EVENT_STATUS_BADGE_CLASS: Record<
  "active" | "finished" | "cancelled" | "archived",
  string
> = {
  active: "bg-emerald-700 text-white dark:bg-emerald-600",
  finished: "bg-[var(--main-red)] text-white",
  cancelled: "bg-zinc-700 text-white dark:bg-zinc-600",
  archived: "bg-zinc-600 text-white dark:bg-zinc-500",
};

/** No sign-up once brackets exist, or event is finished/cancelled/archived. */
export function isEventRegistrationClosed(event: EventStatusSource): boolean {
  if (event.hasBrackets === true) return true;
  const status = getEventStatus(event);
  return (
    status === "active" ||
    status === "finished" ||
    status === "cancelled" ||
    status === "archived"
  );
}
