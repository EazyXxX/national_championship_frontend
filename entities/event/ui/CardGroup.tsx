'use client'
import { EventCard } from "./EventCard";
import { CreateEventCard } from "./CreateEventCard";
import { usePermissionsStore } from "@/entities/user/permissions/store/permissionsStore";
import { useMe } from "@/shared/hooks/useMe";
import { normalizeMediaUrl } from "@/shared/config/api";
import { useEffect, useState } from "react";
import { Loader } from "@/shared/ui/loader";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import { getEvents } from "../api/events";
import type { EventDto } from "../model/types";

export type Event = {
  id: string;
  title: string;
  date: string;
  imageUrl: string | null;
  imageUrls?: string[] | null;
  location: string;
  description?: string;
};

const CardGroup = () => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data, loading, error, refetch } = useAsyncResource(() => getEvents(), []);

  const { data: meData } = useMe();
  const { isAuth } = usePermissionsStore();
  const isAdmin = Boolean(meData?.me?.isAdmin);

  const showCreateButton = mounted && isAuth && isAdmin;
  const events: EventDto[] = data ?? [];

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

  const getImageUrl = (url: string | null | undefined) => {
    return normalizeMediaUrl(url) || "/pankr_mock.png";
  };

  return (
    <>
      {events.length === 0 ? <h3 className="mb-10" suppressHydrationWarning>Зарегистрированных событий нет</h3> : null}
      <div className="w-full place-items-center grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8" suppressHydrationWarning>
        {events.map((event, index) => (
          <EventCard
            key={event.id}
            event={{
              ...event,
              imageUrls: event.imageUrls || [],
              imageUrl: getImageUrl(event.imageUrl),
              link: `/events/${event.id}`,
              title: (event.title[0].toUpperCase() + event.title.slice(1).toLowerCase()).trim(),
              description: event.description ?? undefined,
            }}
            priority={index === 0}
            onEventsChanged={() => void refetch()}
          />
        ))}
        {showCreateButton ? (
          <CreateEventCard onCreated={() => void refetch()} />
        ) : null}
      </div>
    </>
  );
};

export default CardGroup;
