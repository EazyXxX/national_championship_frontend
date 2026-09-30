"use client";

import {
  EventCard,
  formatEventTitle,
  useEvents,
  type EventDto,
} from "@/entities/event";
import { useMe, usePermissionsStore } from "@/entities/user";
import {
  CreateEventModal,
  CreateEventToolbarButton,
  EventCardActions,
} from "@/features/manage-event";
import { NoticeBanner } from "@/shared/ui/notice-banner";
import { BoardError } from "@/shared/ui/board-error";
import { PageLoading } from "@/shared/ui/page-loading";
import { useEffect, useMemo, useState } from "react";

type CatalogFilter = "all" | "mine" | "archive";

const toCardEvent = (event: EventDto) => ({
  ...event,
  imageUrls: event.imageUrls || [],
  imageUrl: event.imageUrl || event.imageUrls?.[0] || "",
  link: `/events/${event.id}`,
  title: formatEventTitle(event.title),
  description: event.description ?? undefined,
});

const gridClassName =
  "grid w-full grid-cols-1 items-stretch gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-8 xl:grid-cols-4 2xl:grid-cols-5";

function isOwnedBy(event: EventDto, userId: string | undefined): boolean {
  if (!userId) return false;
  return event.userId === userId || event.createdBy?.id === userId;
}

export function EventCatalog() {
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<CatalogFilter>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const { data, loading, error, refetch } = useEvents();
  const { me } = useMe();
  const { isAuth } = usePermissionsStore();

  const isManager = Boolean(me?.isRegistrar || me?.isAdmin || me?.isSuperAdmin);
  const isAdmin = Boolean(me?.isAdmin || me?.isSuperAdmin);
  const canCreateEvents = isManager;
  const showManagerFilters = Boolean(mounted && isAuth && isManager);
  const canSeeArchive = showManagerFilters;

  const {
    data: archivedData,
    loading: archivedLoading,
    refetch: refetchArchived,
  } = useEvents({
    archived: true,
    enabled: canSeeArchive && filter === "archive",
  });

  const emailUnverified = me?.emailVerified === false;
  const showCreateButton =
    mounted &&
    isAuth &&
    canCreateEvents &&
    !emailUnverified &&
    filter !== "archive";
  const showVerifyEmailHint =
    mounted && isAuth && canCreateEvents && emailUnverified;

  const canManageEvent = (event: EventDto) =>
    Boolean(me && (isAdmin || isOwnedBy(event, me.id)));

  const activeEvents = useMemo(() => data ?? [], [data]);
  const archivedEvents = useMemo(() => {
    const list = archivedData ?? [];
    if (isAdmin) return list;
    return list.filter((event) => isOwnedBy(event, me?.id));
  }, [archivedData, isAdmin, me?.id]);

  const visibleEvents = useMemo(() => {
    if (filter === "archive") return archivedEvents;
    if (filter === "mine") {
      return activeEvents.filter((event) => isOwnedBy(event, me?.id));
    }
    return activeEvents;
  }, [filter, activeEvents, archivedEvents, me?.id]);

  const listLoading = filter === "archive" ? archivedLoading : loading;

  const refreshCatalog = async () => {
    await Promise.all([refetch(), refetchArchived()]);
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!showManagerFilters && filter !== "all") {
      setFilter("all");
    }
  }, [showManagerFilters, filter]);

  if (loading && filter !== "archive") {
    return <PageLoading label="Загрузка событий..." />;
  }

  if (error && filter !== "archive") {
    return (
      <BoardError
        error={error}
        fallback="Не удалось загрузить события."
        // Кроме основного списка перезапрашиваем архивный: без этого после
        // сбоя переключение на вкладку архива показывало ту же ошибку.
        onRetry={() => Promise.all([refetch(), refetchArchived()])}
      />
    );
  }

  const emptyMessage =
    filter === "archive"
      ? "Архивных событий пока нет"
      : filter === "mine"
        ? "У вас пока нет своих событий"
        : "Зарегистрированных событий нет";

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

      {showManagerFilters || showCreateButton ? (
        <div
          className={`mb-6 flex flex-col gap-4 sm:mb-8 ${
            showManagerFilters && showCreateButton
              ? "sm:flex-row sm:items-center sm:justify-between sm:gap-6"
              : ""
          }`}
        >
          {showManagerFilters ? (
            <div
              role="tablist"
              aria-label="Фильтр событий"
              className="grid w-full grid-cols-3 border-b border-border sm:inline-flex sm:h-9 sm:w-auto sm:shrink-0 sm:gap-1 sm:border-b-0"
            >
              {(
                [
                  { value: "all", label: "Все" },
                  { value: "mine", label: "Мои" },
                  { value: "archive", label: "Архив" },
                ] as const
              ).map((item) => {
                const active = filter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(item.value)}
                    className={
                      active
                        ? "-mb-px border-b-2 border-[var(--main-red)] px-2 py-2.5 text-center text-sm font-semibold text-foreground sm:mb-0 sm:h-9 sm:rounded-md sm:border-0 sm:bg-[var(--main-red)] sm:px-3.5 sm:py-0 sm:text-white"
                        : "border-b-2 border-transparent px-2 py-2.5 text-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:h-9 sm:rounded-md sm:border-0 sm:px-3.5 sm:py-0 sm:hover:bg-black/5 dark:sm:hover:bg-white/8"
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          ) : null}

          {showCreateButton ? (
            <CreateEventToolbarButton onClick={() => setCreateOpen(true)} />
          ) : null}
        </div>
      ) : null}

      {showCreateButton ? (
        <CreateEventModal
          isOpen={createOpen}
          onClose={() => setCreateOpen(false)}
          onSuccess={() => {
            // `createEvent`/`updateEvent` уже обновили кэш списка.
          }}
        />
      ) : null}

      {listLoading ? (
        <PageLoading
          label={
            filter === "archive" ? "Загрузка архива..." : "Загрузка событий..."
          }
        />
      ) : (
        <>
          {visibleEvents.length === 0 && !showCreateButton ? (
            <h3 className="mb-6 sm:mb-10">{emptyMessage}</h3>
          ) : null}
          {visibleEvents.length === 0 && showCreateButton ? (
            <p className="mb-4 text-sm text-muted-foreground">{emptyMessage}</p>
          ) : null}
          <div className={gridClassName}>
            {visibleEvents.map((event, index) => {
              const cardEvent = toCardEvent(event);
              return (
                <EventCard
                  key={event.id}
                  event={cardEvent}
                  priority={filter !== "archive" && index === 0}
                  actions={
                    canManageEvent(event) ? (
                      <EventCardActions
                        event={cardEvent}
                        onChanged={(updated) => {
                          // Правка карточки сама обновляет каталог (ответ мутации +
                          // инвалидация списка в entities/event): повторный
                          // запрос был бы дублем. Удаление/архивация приходят без
                          // аргумента — им нужен перезапрос.
                          if (!updated) void refreshCatalog();
                        }}
                      />
                    ) : null
                  }
                />
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
