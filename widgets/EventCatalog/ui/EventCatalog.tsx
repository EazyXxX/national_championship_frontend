"use client";

import { EventCard, getEvents, type EventDto } from "@/entities/event";
import { useMe, usePermissionsStore } from "@/entities/user";
import { CreateEventCard, EventCardActions } from "@/features/manage-event";
import { normalizeMediaUrl } from "@/shared/config/api";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import { Loader } from "@/shared/ui/loader";
import { useEffect, useState } from "react";

const toCardEvent = (event: EventDto) => ({
  ...event,
  imageUrls: event.imageUrls || [],
  imageUrl: normalizeMediaUrl(event.imageUrl) || "/pankr_mock.png",
  link: `/events/${event.id}`,
  title: (event.title[0].toUpperCase() + event.title.slice(1).toLowerCase()).trim(),
  description: event.description ?? undefined,
});

export function EventCatalog() {
  const [mounted, setMounted] = useState(false);
  const { data, loading, error, refetch } = useAsyncResource(() => getEvents(), []);
  const { me } = useMe();
  const { isAuth } = usePermissionsStore();
  const isAdmin = Boolean(me?.isAdmin);
  const showCreateButton = mounted && isAuth && isAdmin;
  const events = data ?? [];

  useEffect(() => {
    setMounted(true);
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader size="lg" label="Загрузка событий..." />
      </div>
    );
  }

  if (error) {
    return <div>Ошибка при загрузке событий: {error.message}</div>;
  }

  return (
    <>
      {events.length === 0 ? (
        <h3 className="mb-10">Зарегистрированных событий нет</h3>
      ) : null}
      <div className="w-full place-items-center grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8">
        {events.map((event, index) => (
          <EventCard
            key={event.id}
            event={toCardEvent(event)}
            priority={index === 0}
            actions={
              showCreateButton ? (
                <EventCardActions
                  event={toCardEvent(event)}
                  onChanged={() => void refetch()}
                />
              ) : null
            }
          />
        ))}
        {showCreateButton ? (
          <CreateEventCard onCreated={() => void refetch()} />
        ) : null}
      </div>
    </>
  );
}
