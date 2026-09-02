"use client";

import {
  EventCard,
  formatEventTitle,
  useEvents,
  type EventDto,
} from "@/entities/event";
import { useMe, usePermissionsStore } from "@/entities/user";
import { CreateEventCard, EventCardActions } from "@/features/manage-event";
import { NoticeBanner } from "@/shared/ui/notice-banner";
import { Loader } from "@/shared/ui/loader";
import { useEffect, useState } from "react";

const toCardEvent = (event: EventDto) => ({
  ...event,
  imageUrls: event.imageUrls || [],
  imageUrl: event.imageUrl || event.imageUrls?.[0] || "",
  link: `/events/${event.id}`,
  title: formatEventTitle(event.title),
  description: event.description ?? undefined,
});

export function EventCatalog() {
  const [mounted, setMounted] = useState(false);
  const { data, loading, error, refetch } = useEvents();
  const { me } = useMe();
  const { isAuth } = usePermissionsStore();
  const canCreateEvents = Boolean(
    me?.isRegistrar || me?.isAdmin || me?.isSuperAdmin,
  );
  const emailUnverified = me?.emailVerified === false;
  const showCreateButton = mounted && isAuth && canCreateEvents && !emailUnverified;
  const showVerifyEmailHint = mounted && isAuth && canCreateEvents && emailUnverified;
  const events = data ?? [];

  const canManageEvent = (event: EventDto) =>
    Boolean(
      me &&
        (me.isAdmin ||
          me.isSuperAdmin ||
          event.userId === me.id),
    );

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
      {showVerifyEmailHint ? (
        <NoticeBanner
          variant="required"
          className="mb-6 sm:mb-8"
          message="Для создания событий необходимо подтвердить email."
          href="/account"
          linkLabel="Подтвердить в кабинете"
        />
      ) : null}
      {events.length === 0 ? (
        <h3 className="mb-6 sm:mb-10">Зарегистрированных событий нет</h3>
      ) : null}
      <div className="grid w-full grid-cols-1 items-stretch gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-8 xl:grid-cols-4 2xl:grid-cols-5">
        {events.map((event, index) => {
          const cardEvent = toCardEvent(event);
          return (
            <EventCard
              key={event.id}
              event={cardEvent}
              priority={index === 0}
              actions={
                canManageEvent(event) ? (
                  <EventCardActions
                    event={cardEvent}
                    onChanged={() => refetch()}
                  />
                ) : null
              }
            />
          );
        })}
        {showCreateButton ? (
          <CreateEventCard onCreated={() => void refetch()} />
        ) : null}
      </div>
    </>
  );
}
