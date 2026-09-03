import {
  EVENT_PAGE_COLUMN_CLASS,
  EVENT_PAGE_HERO_CLASS,
  EVENT_PAGE_SURFACE_CLASS,
} from "@/entities/event/ui/eventCardStyles";

export function EventPageSkeleton() {
  return (
    <div
      className={EVENT_PAGE_COLUMN_CLASS}
      aria-busy="true"
      aria-label="Загрузка события"
    >
      <div className={`overflow-hidden rounded-lg ${EVENT_PAGE_SURFACE_CLASS}`}>
        <div className={`animate-pulse bg-foreground/10 ${EVENT_PAGE_HERO_CLASS}`} />
        <div className="flex w-full flex-col p-4 sm:p-6 lg:p-8">
          <div className="mb-4 h-8 w-3/4 animate-pulse rounded bg-foreground/10 sm:h-10" />
          <div className="mb-6 space-y-3">
            <div className="h-4 w-40 animate-pulse rounded bg-foreground/10" />
            <div className="h-4 w-56 animate-pulse rounded bg-foreground/10" />
            <div className="h-4 w-36 animate-pulse rounded bg-foreground/10" />
          </div>
          <div className="h-11 w-full animate-pulse rounded-md bg-foreground/10 sm:h-9 sm:w-40" />
        </div>
      </div>
      <div
        className={`mt-6 rounded-lg p-4 sm:mt-8 sm:p-6 lg:p-8 ${EVENT_PAGE_SURFACE_CLASS}`}
      >
        <div className="mb-4 h-7 w-32 animate-pulse rounded bg-foreground/10" />
        <div className="space-y-2">
          <div className="h-4 w-full animate-pulse rounded bg-foreground/10" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-foreground/10" />
        </div>
      </div>
    </div>
  );
}
