import { cn } from "@/shared/lib/utils";
import {
  EVENT_STATUS_BADGE_CLASS,
  EVENT_STATUS_LABEL,
  getEventStatus,
  isVisibleEventStatus,
  type EventStatusSource,
} from "../lib/eventStatus";

type EventStatusBadgeProps = {
  event: EventStatusSource;
  className?: string;
};

export function EventStatusBadge({ event, className }: EventStatusBadgeProps) {
  const status = getEventStatus(event);
  if (!isVisibleEventStatus(status)) return null;

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-md px-2.5 py-1 text-xs font-semibold tracking-wide uppercase",
        EVENT_STATUS_BADGE_CLASS[status],
        className,
      )}
    >
      {EVENT_STATUS_LABEL[status]}
    </span>
  );
}
