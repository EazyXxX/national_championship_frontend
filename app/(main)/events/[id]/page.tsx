import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { EventPage } from "@/widgets/EventPage";
import {
  getEvent,
  getPublicEventParticipantsCount,
  type EventDto,
} from "@/entities/event";
import { getServerQueryClient, queryKeys } from "@/shared/lib/query";

type PageProps = { params: Promise<{ id: string }> };

/** ISR: страница события пере-рендерится не чаще раза в минуту на бэкграунде. */
export const revalidate = 60;

/**
 * Публичная страница события — Server Component с prefetch'ем данных
 * ещё на сервере: деталь события + публичное число участников (тот же набор,
 * что прогревает `prefetchEventData` при hover по карточке).
 *
 * HTML первого ответа содержит контент; client-виджет `EventPage` гидрируется
 * из деhydrated-кэша и продолжает жить обычным образом (поллинг статуса,
 * регистрация).
 * Ошибка запроса не роняет страницу: виджет сам показывает экран ошибки и
 * умеет повторить запрос на клиенте.
 */
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  let event: EventDto | null = null;
  try {
    event = await getEvent(id);
  } catch {
    return { title: "Событие" };
  }

  const title = `${event.title} — Национальный чемпионат`;
  const description =
    event.description?.slice(0, 160) ||
    `Соревнование ${event.date ? event.date.slice(0, 10) : ""} · ${event.location}`;
  const images = [
    ...new Set(
      [event.imageUrl, ...(event.imageUrls ?? [])].filter(
        (src): src is string => Boolean(src),
      ),
    ),
  ].map((src) => ({ url: src }));

  return {
    title,
    description,
    openGraph: { title, description, images },
  };
}

export default async function EventRoutePage({ params }: PageProps) {
  const { id } = await params;
  const queryClient = getServerQueryClient();

  await Promise.all([
    queryClient
      .prefetchQuery({
        queryKey: queryKeys.events.detail(id),
        queryFn: () => getEvent(id),
      })
      .catch(() => {
        /* экран ошибки покажет клиентский виджет */
      }),
    queryClient
      .prefetchQuery({
        queryKey: queryKeys.eventParticipants.count(id),
        queryFn: () => getPublicEventParticipantsCount(id),
      })
      .catch(() => {
        /* счётчик участников подгрузится на клиенте */
      }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <EventPage />
    </HydrationBoundary>
  );
}
