export type EventStatus =
  | "draft"
  | "registration"
  | "active"
  | "finished"
  | "cancelled";

export type EventStatusSource = {
  isOver?: boolean;
  archivedAt?: string | null;
  cancelledAt?: string | null;
  startedAt?: string | null;
  canDelete?: boolean;
  canCancel?: boolean;
  hasBrackets?: boolean;
};

export function getEventStatus(event: EventStatusSource): EventStatus {
  if (event.cancelledAt) return "cancelled";
  if (event.isOver || event.archivedAt) return "finished";
  if (event.startedAt) return "active";
  if (event.canDelete === true) return "draft";
  return "registration";
}

/** Only lifecycle milestones are shown as a badge — not draft/open registration. */
export function isVisibleEventStatus(
  status: EventStatus,
): status is "active" | "finished" | "cancelled" {
  return (
    status === "active" || status === "finished" || status === "cancelled"
  );
}

export const EVENT_STATUS_LABEL: Record<
  "active" | "finished" | "cancelled",
  string
> = {
  active: "Идёт",
  finished: "Завершено",
  cancelled: "Отменено",
};

export const EVENT_STATUS_BADGE_CLASS: Record<
  "active" | "finished" | "cancelled",
  string
> = {
  active: "bg-emerald-700 text-white dark:bg-emerald-600",
  finished: "bg-[var(--main-red)] text-white",
  cancelled: "bg-zinc-700 text-white dark:bg-zinc-600",
};

/** No sign-up once brackets exist, competition started, or event is finished/cancelled. */
export function isEventRegistrationClosed(event: EventStatusSource): boolean {
  if (event.hasBrackets === true || event.startedAt) return true;
  const status = getEventStatus(event);
  return (
    status === "active" || status === "finished" || status === "cancelled"
  );
}
