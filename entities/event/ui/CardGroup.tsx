'use client'
import { EventCard } from "./EventCard";
import { GET_ALL_EVENTS } from "../model/queries";
import { useQuery, useApolloClient } from "@apollo/client";
import { CreateEventCard } from "./CreateEventCard";
import { usePermissionsStore } from "@/entities/user/permissions/store/permissionsStore";
import { useMe } from "@/shared/hooks/useMe";
import { normalizeMediaUrl } from "@/shared/config/api";
import { useEffect, useMemo, useState } from "react";
import { Loader } from "@/shared/ui/loader";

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
  const client = useApolloClient();
  const [mounted, setMounted] = useState(false);

  // Отслеживаем монтирование для избежания гидратационных расхождений
  useEffect(() => {
    setMounted(true);
  }, []);

  // Делаем клиентский запрос и подписываемся на обновления cache
  const { data, loading, error } = useQuery(GET_ALL_EVENTS, {
    fetchPolicy: "cache-and-network",
    nextFetchPolicy: "cache-first",
    ssr: false,
    // НЕ пропускаем запрос, чтобы подписаться на изменения cache
  });

  const { data: meData } = useMe();
  const { isAuth } = usePermissionsStore();
  const isAdmin = Boolean(meData?.me?.isAdmin);

  // Показываем CreateEventCard только после монтирования, чтобы избежать расхождения
  const showCreateButton = mounted && isAuth && isAdmin;

  // Используем данные из Apollo cache (которые могут быть обновлены через мутации)
  const events = useMemo(() => {
    if (data && 'events' in data) {
      return data.events || [];
    }
    return [];
  }, [data]);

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

  const getImageUrl = (url: string | null) => {
    return normalizeMediaUrl(url) || "/pankr_mock.png";
  };

  return (
    <>
      {events.length === 0 ? <h3 className="mb-10" suppressHydrationWarning>Зарегистрированных событий нет</h3> : null}
      <div className="w-full place-items-center grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8" suppressHydrationWarning>
        {events.map((event: Event, index: number) => (
          <EventCard
            key={event.id}
            event={{
              ...event,
              imageUrls: event.imageUrls || [],
              imageUrl: getImageUrl(event.imageUrl),
              link: `/events/${event.id}`,
              title: (event.title[0].toUpperCase() + event.title.slice(1).toLowerCase()).trim()
            }}
            priority={index === 0} // Priority только для первого изображения (LCP оптимизация)
          />
        ))}
        {showCreateButton ? <CreateEventCard /> : null}
      </div>
    </>
  );
};

export default CardGroup;
