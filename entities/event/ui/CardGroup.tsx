'use client'
import { EventCard } from "./EventCard";
import { GET_ALL_EVENTS } from "../model/queries";
import { useQuery } from "@apollo/client";
import { CreateEventCard } from "./CreateEventCard";
import { usePermissionsStore } from "@/entities/user/permissions/store/permissionsStore";
import { useMe } from "@/shared/hooks/useMe";

type Event = {
  id: number;
  title: string;
  date: string;
  imageUrl: string;
  location: string;
};

const CardGroup = () => {
  const { data, loading, error } = useQuery(GET_ALL_EVENTS);
  const { data: meData } = useMe();
  const { isAuth } = usePermissionsStore();
  const isAdmin = Boolean(meData?.me?.isAdmin);

  if (loading) {
    return <div>Загрузка событий...</div>;
  }

  if (error) {
    return <div>Ошибка при загрузке событий: {error.message}</div>;
  }

  // Fallback
  const events = data?.events || [];

  const getImageUrl = (url: string) => {
    if (!url) return "/pankr_logo.png";

    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }

    return url.startsWith('/') ? url : `/${url}`;
  };

  return (
    <>
      {events.length === 0 ? <h3 className="mb-10">Зарегистрированных событий нет</h3> : null}
      <div className="w-full place-items-center grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8">
        {events.map((event: Event) => (
          <EventCard
            key={event.id}
            event={{
              ...event,
              imageUrl: getImageUrl(event.imageUrl),
              link: `/events/${event.id}`,
              title: (event.title[0].toUpperCase() + event.title.slice(1).toLowerCase()).trim()
            }}
          />
        ))}
        {isAuth && isAdmin ? <CreateEventCard /> : null}
      </div>
    </>
  );
};

export default CardGroup;
