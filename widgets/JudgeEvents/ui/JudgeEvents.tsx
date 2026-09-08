"use client";

import { EventCard, formatEventTitle } from "@/entities/event";
import { getMyJudgeEvents } from "@/entities/bracket";
import { useMe } from "@/entities/user";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import { normalizeMediaUrl } from "@/shared/config/api";
import { Loader } from "@/shared/ui/loader";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export type Event = {
  id: string;
  title: string;
  date: string;
  imageUrl: string | null;
  imageUrls?: string[] | null;
  location: string;
  description?: string;
  isOver?: boolean;
};

const AdminPage = () => {
  const { me, loading: meLoading } = useMe();
  const router = useRouter();

  const isJudge = Boolean(me?.isJudge);
  const isAuth = Boolean(me);

  useEffect(() => {
    if (!meLoading && (!isAuth || !isJudge)) {
      router.push("/");
    }
  }, [meLoading, isAuth, isJudge, router]);

  const {
    data: eventsData,
    loading,
    error,
  } = useAsyncResource(() => getMyJudgeEvents(), [isAuth, isJudge], {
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
        <div className="rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700">
          <p>Ошибка при загрузке событий: {error.message}</p>
        </div>
      </div>
    );
  }

  const events: Event[] = (eventsData ?? []).map((event) => ({
    id: event.id,
    title: event.title,
    date: event.date,
    imageUrl: event.imageUrl ?? null,
    imageUrls: event.imageUrls ?? [],
    location: event.location,
    description: event.description ?? undefined,
    isOver: event.isOver,
  }));

  const activeEvents = events.filter((event: Event) => !event.isOver);
  const completedEvents = events.filter((event: Event) => event.isOver);

  const getImageUrl = (url: string | null) => {
    return normalizeMediaUrl(url) || "/pankr_mock.png";
  };

  const renderEventCard = (event: Event, index: number) => (
    <EventCard
      key={event.id}
      event={{
        id: event.id,
        title: formatEventTitle(event.title),
        date: event.date,
        location: event.location,
        description: event.description,
        imageUrl: getImageUrl(event.imageUrl ?? event.imageUrls?.[0] ?? null),
        imageUrls: event.imageUrls || [],
        link: `/admin/${event.id}/fights`,
      }}
      priority={index === 0}
    />
  );

  const showLoader = meLoading || loading;

  return (
    <main suppressHydrationWarning>
      <h1 className="mb-8 text-3xl font-bold">Административная панель судьи</h1>
      {showLoader ? (
        <div className="flex justify-center py-16">
          <Loader size="lg" label="Загрузка..." />
        </div>
      ) : events.length === 0 ? (
        <div className="rounded border border-blue-400 bg-blue-100 px-4 py-3 text-blue-700">
          <p>На данный момент вы не назначены судьей ни на одно соревнование.</p>
        </div>
      ) : (
        <>
          {activeEvents.length > 0 ? (
            <div className="mb-12">
              <h2 className="mb-4 text-2xl font-semibold">Активные соревнования</h2>
              <p className="mb-6 text-gray-600">
                Вы назначены судьей на {activeEvents.length}{" "}
                {activeEvents.length === 1
                  ? "активное соревнование"
                  : "активных соревнований"}
                :
              </p>
              <div
                className="grid w-full grid-cols-1 place-items-center gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
                suppressHydrationWarning
              >
                {activeEvents.map((event: Event, index: number) =>
                  renderEventCard(event, index),
                )}
              </div>
            </div>
          ) : (
            <div className="mb-12 rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-900/20">
              <p className="text-yellow-800 dark:text-yellow-200">
                У вас нет активных соревнований на данный момент.
              </p>
            </div>
          )}

          {completedEvents.length > 0 && (
            <div>
              <h2 className="mb-4 text-2xl font-semibold">Завершённые соревнования</h2>
              <p className="mb-6 text-gray-600">
                Завершённых соревнований: {completedEvents.length}
              </p>
              <div
                className="grid w-full grid-cols-1 place-items-center gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
                suppressHydrationWarning
              >
                {completedEvents.map((event: Event, index: number) =>
                  renderEventCard(event, index),
                )}
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
};

export default AdminPage;
