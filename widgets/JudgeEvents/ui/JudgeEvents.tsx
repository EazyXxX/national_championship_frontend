"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect } from "react";
import { Calendar, ChevronRight, MapPin } from "lucide-react";
import { formatEventTitle } from "@/entities/event";
import {
  getEventFights,
  getMyMatsByEvent,
  useMyJudgeEvents,
} from "@/entities/bracket";
import { useMe } from "@/entities/user";
import { openFightDesk } from "@/features/open-fight";
import { showNavigationVeil } from "@/shared/ui/navigation-veil";
import { formatDate } from "@/shared/lib/date/formatDate";
import { cn } from "@/shared/lib/utils";
import { Loader } from "@/shared/ui/loader";
import { BoardError } from "@/shared/ui/board-error";
import { selectNextFightId } from "../model/next-fight";

type JudgeEvent = {
  id: string;
  title: string;
  date: string;
  location: string;
};

function EventRow({
  event,
  onOpen,
}: {
  event: JudgeEvent;
  onOpen: (eventId: string) => void;
}) {
  return (
    <Link
      href={`/admin/${event.id}/mats`}
      onClick={(e) => {
        // Модификатор — открыть ковры в новой вкладке, а не пульт боя.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        void onOpen(event.id);
      }}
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

const JudgeEvents = () => {
  const { me, loading: meLoading } = useMe();
  const router = useRouter();

  const isJudge = Boolean(me?.isJudge);
  const isAuth = Boolean(me);

  useEffect(() => {
    if (!meLoading && (!isAuth || !isJudge)) {
      router.push("/");
    }
  }, [meLoading, isAuth, isJudge, router]);

  const handleRowOpen = useCallback(
    async (eventId: string) => {
      // Шторка закрывает кадры, пока разрешается бой.
      showNavigationVeil({ lockScroll: true });
      try {
        const [mats, fights] = await Promise.all([
          getMyMatsByEvent(eventId),
          getEventFights(eventId),
        ]);
        const nextFightId = selectNextFightId(mats, fights);
        if (nextFightId) {
          // Тот же вход, что и «Судить» на экране ковров.
          openFightDesk(router, eventId, nextFightId);
          return;
        }
      } catch {
        // Не удалось разрешить бой — показываем список ковров.
      }
      router.push(`/admin/${eventId}/mats`);
    },
    [router],
  );

  const {
    data: eventsData,
    loading,
    error,
    refetch,
  } = useMyJudgeEvents({
    enabled: !meLoading && isAuth && isJudge,
  });

  if (!meLoading && (!isAuth || !isJudge)) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="rounded border border-yellow-400 bg-yellow-100 px-4 py-3 text-yellow-700">
          <p>Доступ запрещен. Требуются права судьи.</p>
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

  const activeEvents: JudgeEvent[] = (eventsData ?? [])
    .filter((event) => !event.isOver && !event.cancelledAt)
    .map((event) => ({
      id: event.id,
      title: event.title,
      date: event.date,
      location: event.location,
    }));

  const showLoader = meLoading || loading;

  return (
    <main>
      <h1 className="mb-6 text-3xl font-bold">Мои соревнования</h1>

      {showLoader ? (
        <div className="flex justify-center py-16">
          <Loader size="lg" label="Загрузка..." />
        </div>
      ) : activeEvents.length === 0 ? (
        <p className="text-muted-foreground">
          Нет активных соревнований, на которые вы назначены судьёй.
        </p>
      ) : (
        <ul className="flex w-full max-w-xl flex-col gap-2">
          {activeEvents.map((event) => (
            <li key={event.id}>
              <EventRow event={event} onOpen={handleRowOpen} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
};

export default JudgeEvents;
