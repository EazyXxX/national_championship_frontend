"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Calendar, ChevronRight, MapPin } from "lucide-react";
import { formatEventTitle } from "@/entities/event";
import { useEvents } from "@/entities/event";
import { useMe } from "@/entities/user";
import { isPlatformAdmin } from "@/entities/user";
import { formatDate } from "@/shared/lib/date/formatDate";
import { cn } from "@/shared/lib/utils";
import { Loader } from "@/shared/ui/loader";
import { BoardError } from "@/shared/ui/board-error";

type AdminEvent = {
  id: string;
  title: string;
  date: string;
  location: string;
};

function EventRow({ event }: { event: AdminEvent }) {
  return (
    <Link
      href={`/admin/${event.id}`}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border border-border bg-card px-4 py-3.5",
        "transition-colors hover:border-foreground/20 hover:bg-foreground/[0.04]",
      )}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="truncate text-base font-semibold text-foreground">
          {formatEventTitle(event.title)}
        </p>
        <div className="flex flex-col gap-1 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-1">
          <p className="flex min-w-0 items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <time dateTime={event.date}>
              {formatDate(event.date, { weekday: "short" })}
            </time>
          </p>
          <p className="flex min-w-0 items-start gap-1.5 sm:items-center">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:mt-0" />
            <span className="line-clamp-2 sm:line-clamp-1">
              {event.location}
            </span>
          </p>
        </div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

const AdminEvents = () => {
  const { me, loading: meLoading } = useMe();
  const router = useRouter();

  const isAdmin = isPlatformAdmin(me);
  const isAuth = Boolean(me);

  useEffect(() => {
    if (!meLoading && (!isAuth || !isAdmin)) {
      router.push("/");
    }
  }, [meLoading, isAuth, isAdmin, router]);

  const {
    data: eventsData,
    loading,
    error,
    refetch,
  } = useEvents({
    enabled: !meLoading && isAuth && isAdmin,
  });

  if (!meLoading && (!isAuth || !isAdmin)) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="rounded border border-yellow-400 bg-yellow-100 px-4 py-3 text-yellow-700">
          <p>Доступ запрещен. Требуются права администратора.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <BoardError
          error={error}
          fallback="Не удалось загрузить события."
          onRetry={refetch}
        />
      </div>
    );
  }

  const activeEvents: AdminEvent[] = (eventsData ?? [])
    .filter((event) => !event.isOver)
    .map((event) => ({
      id: event.id,
      title: event.title,
      date: event.date,
      location: event.location,
    }));

  const showLoader = meLoading || loading;

  return (
    <main>
      <h1 className="mb-6 text-3xl font-bold">Администрирование</h1>

      {showLoader ? (
        <div className="flex justify-center py-16">
          <Loader size="lg" label="Загрузка..." />
        </div>
      ) : activeEvents.length === 0 ? (
        <p className="text-muted-foreground">
          Нет активных соревнований для администрирования.
        </p>
      ) : (
        <ul className="flex w-full max-w-xl flex-col gap-2">
          {activeEvents.map((event) => (
            <li key={event.id}>
              <EventRow event={event} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
};

export default AdminEvents;
