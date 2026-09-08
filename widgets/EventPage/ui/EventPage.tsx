"use client";

import {
  getMyEventRegistration,
  getPublicEventParticipantsCount,
  listEventParticipantSummaries,
  registerForEvent,
  unregisterFromEvent,
  useEvent,
  eventImageSrcs,
  eventRegistrationErrorMessage,
  isAlreadyRegisteredError,
  isEventRegistrationClosed,
  EventStatusBadge,
  EVENT_PAGE_COLUMN_CLASS,
  EVENT_PAGE_SURFACE_CLASS,
  EVENT_PAGE_HERO_CLASS,
  type EventParticipant,
} from "@/entities/event";
import {
  isPlatformAdmin,
  useMe,
  usePermissionsStore,
} from "@/entities/user";
import { accountHref, useAuthModalStore } from "@/features/auth";
import { EventCardActions } from "@/features/manage-event";
import { ApiError } from "@/shared/api/http";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { useSwipeGallery } from "@/shared/hooks/useSwipeGallery";
import { formatDate } from "@/shared/lib/date/formatDate";
import { DEFAULT_IMAGE, resolveMediaSrc } from "@/shared/lib/media/imageUrl";
import { Button } from "@/shared/ui/button";
import { NoticeBanner } from "@/shared/ui/notice-banner";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { Calendar, MapPin, Scale, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { notify } from "@/shared/ui/notify";
import {
  MEDIA_DOT_ACTIVE_CLASS,
  MEDIA_DOT_IDLE_CLASS,
} from "@/shared/ui/media-frame";
import { MediaNavButton } from "@/shared/ui/media-nav-button";
import { EventHeroMedia } from "./EventHeroMedia";
import { EventImageLightbox } from "./EventImageLightbox";
import { EventPageSkeleton } from "./EventPageSkeleton";

function participantsLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} участник`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} участника`;
  }
  return `${count} участников`;
}

const Event = () => {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const [isUnregisterModalOpen, setIsUnregisterModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [modalImageIndex, setModalImageIndex] = useState<number | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isUnregistering, setIsUnregistering] = useState(false);
  const [optimisticRegistered, setOptimisticRegistered] = useState<
    boolean | null
  >(null);
  const [optimisticNeedsPayment, setOptimisticNeedsPayment] = useState<
    boolean | null
  >(null);

  const { isAuth } = usePermissionsStore();
  const { me, refetch: refetchMe } = useMe();
  const openAuth = useAuthModalStore((s) => s.open);
  const isDesktop = useMediaQuery("(min-width: 640px)");

  const {
    data: event,
    loading: eventLoading,
    error: eventError,
    refetch: refetchEvent,
  } = useEvent(id);

  const canManageEvent = Boolean(
    isPlatformAdmin(me) ||
      event?.userId === me?.id ||
      event?.createdBy?.id === me?.id,
  );
  const showAdminButton = isPlatformAdmin(me);

  const { data: participantsCountData, refetch: refetchParticipantsCount } =
    useAsyncResource(() => getPublicEventParticipantsCount(id), [id], {
      enabled: Boolean(id) && !canManageEvent,
    });

  const { data: managerParticipantsData, refetch: refetchParticipants } =
    useAsyncResource(
      () => listEventParticipantSummaries(id),
      [id, canManageEvent],
      {
        enabled: Boolean(id) && canManageEvent,
      },
    );

  const {
    data: myRegistration,
    refetch: refetchMyRegistration,
  } = useAsyncResource(() => getMyEventRegistration(id), [id, isAuth], {
    enabled: Boolean(id) && isAuth,
  });

  const emailUnverified = me?.emailVerified === false;
  const isEventCancelled = Boolean(event?.cancelledAt);
  const isEventFinished = Boolean(event?.isOver || event?.archivedAt);

  const participantsCount = canManageEvent
    ? (managerParticipantsData?.length ?? 0)
    : (participantsCountData?.count ?? 0);

  const participantsCountLoading = canManageEvent
    ? managerParticipantsData === null
    : participantsCountData === null;

  const eventImages = useMemo(
    () => eventImageSrcs(event?.imageUrl, event?.imageUrls),
    [event?.imageUrl, event?.imageUrls],
  );
  const hasMultipleImages = eventImages.length > 1;

  const nextImage = () => {
    setCurrentImageIndex((prev) =>
      prev === eventImages.length - 1 ? 0 : prev + 1,
    );
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) =>
      prev === 0 ? eventImages.length - 1 : prev - 1,
    );
  };

  const imageSwipe = useSwipeGallery({
    enabled: hasMultipleImages,
    onPrev: prevImage,
    onNext: nextImage,
  });

  const refetchRegistrationState = async () => {
    const tasks: Promise<unknown>[] = [refetchMyRegistration()];
    if (canManageEvent) {
      tasks.push(refetchParticipants());
    } else {
      tasks.push(refetchParticipantsCount());
    }
    await Promise.all(tasks);
  };

  const handleRegister = async () => {
    setIsRegistering(true);
    try {
      await registerForEvent(id);
      setOptimisticRegistered(true);
      setOptimisticNeedsPayment(true);
      notify.success("Вы зарегистрированы на событие");
      await refetchRegistrationState();
      setOptimisticRegistered(null);
      setOptimisticNeedsPayment(null);
    } catch (error) {
      if (isAlreadyRegisteredError(error)) {
        setOptimisticRegistered(true);
        notify.info("Вы уже записаны на это событие");
        await refetchRegistrationState();
        setOptimisticRegistered(null);
        return;
      }
      setOptimisticRegistered(null);
      setOptimisticNeedsPayment(null);
      notify.error(eventRegistrationErrorMessage(error));
    } finally {
      setIsRegistering(false);
    }
  };

  const handleRegisterRef = useRef(handleRegister);
  handleRegisterRef.current = handleRegister;

  const handleUnregister = async () => {
    setIsUnregistering(true);
    try {
      await unregisterFromEvent(id);
      setIsUnregisterModalOpen(false);
      setOptimisticRegistered(false);
      setOptimisticNeedsPayment(false);
      notify.success("Регистрация на событие отменена");
      await refetchRegistrationState();
      setOptimisticRegistered(null);
      setOptimisticNeedsPayment(null);
    } catch (error) {
      setOptimisticRegistered(null);
      setOptimisticNeedsPayment(null);
      const message =
        error instanceof ApiError
          ? error.message
          : "Не удалось отменить регистрацию на событие.";
      notify.error(message);
    } finally {
      setIsUnregistering(false);
    }
  };

  const isRegistered =
    optimisticRegistered ?? Boolean(myRegistration);

  const needsPayment =
    optimisticNeedsPayment ?? myRegistration?.isPaid === false;

  const profileIncomplete =
    Boolean(me) && (!me?.gender?.trim() || !me?.dateOfBirth?.trim());

  if (eventLoading && !event) {
    return <EventPageSkeleton />;
  }

  if (eventError) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-8">
        <div className="rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-200">
          <p>Ошибка: {eventError.message}</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-8">
        <div className="rounded border border-yellow-400 bg-yellow-100 px-4 py-3 text-yellow-700 dark:border-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-200">
          <p>Событие не найдено</p>
        </div>
      </div>
    );
  }

  const handlePayRegistration = () => {
    notify.info("Оплата появится в ближайшее время", { duration: 3000 });
  };

  const currentImageUrl =
    eventImages[Math.min(currentImageIndex, eventImages.length - 1)];
  const registrationClosed = isEventRegistrationClosed(event);

  const handleManageChanged = async () => {
    const next = await refetchEvent();
    if (!next) {
      router.push("/events");
    }
  };

  const manageEventProps = {
    id: event.id,
    title: event.title,
    date: event.date,
    location: event.location,
    description: event.description ?? undefined,
    imageUrl: event.imageUrl || "",
    imageUrls: event.imageUrls,
    images: event.images,
    updatedAt: event.updatedAt,
    isOver: event.isOver,
    archivedAt: event.archivedAt,
    cancelledAt: event.cancelledAt,
    canDelete: event.canDelete,
    canArchive: event.canArchive,
    canCancel: event.canCancel,
  };

  const actionBtnClass =
    "h-11 w-full !border-0 shadow-none outline-none ring-0 bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)] dark:text-white sm:h-9 sm:w-auto";

  const registrationActions = registrationClosed ? null : (
    <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
      {!isAuth ? (
        <Button
          type="button"
          className={actionBtnClass}
          onClick={() =>
            openAuth({
              title: "Войдите, чтобы записаться",
              next: `/events/${id}`,
              onSignIn: () => {
                void (async () => {
                  try {
                    const profile = await refetchMe();
                    if (!profile?.emailVerified) return;
                  } catch {
                    return;
                  }
                  await handleRegisterRef.current();
                })();
              },
            })
          }
        >
          Записаться
        </Button>
      ) : isRegistered ? (
        <>
          {needsPayment && (
            <Button
              type="button"
              onClick={handlePayRegistration}
              className="h-11 w-full !border-0 bg-emerald-600 text-white shadow-none outline-none ring-0 hover:bg-emerald-700 dark:text-white sm:h-9 sm:w-auto"
            >
              Оплатить регистрацию
            </Button>
          )}
          <Button
            type="button"
            className={actionBtnClass}
            onClick={() => setIsUnregisterModalOpen(true)}
          >
            Отменить запись
          </Button>
        </>
      ) : emailUnverified ? (
        <NoticeBanner
          variant="required"
          className="w-full"
          message="Чтобы записаться, подтвердите почту в личном кабинете."
          href={accountHref(`/events/${id}`)}
          linkLabel="Перейти в личный кабинет"
        />
      ) : (
        <Button
          type="button"
          onClick={() => void handleRegister()}
          disabled={isRegistering}
          className={actionBtnClass}
        >
          {isRegistering ? "Запись…" : "Записаться"}
        </Button>
      )}
    </div>
  );

  return (
    <>
      <div className={EVENT_PAGE_COLUMN_CLASS}>
        <div className={`overflow-hidden rounded-lg ${EVENT_PAGE_SURFACE_CLASS}`}>
          <div
            className={`group relative w-full touch-pan-y ${
              currentImageUrl !== DEFAULT_IMAGE ? "cursor-pointer" : ""
            }`}
            onPointerDown={imageSwipe.onPointerDown}
            onClickCapture={imageSwipe.onClickCapture}
            onClick={() => {
              if (currentImageUrl !== DEFAULT_IMAGE) {
                setIsImageModalOpen(true);
                setModalImageIndex(currentImageIndex);
              }
            }}
          >
            <EventHeroMedia
              src={currentImageUrl}
              alt={event.title}
              priority
              lockFrame
              className={EVENT_PAGE_HERO_CLASS}
              onError={() => {
                if (currentImageUrl !== DEFAULT_IMAGE) {
                  setCurrentImageIndex(0);
                }
              }}
            >
            {hasMultipleImages && (
              <>
                <MediaNavButton
                  direction="prev"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevImage();
                  }}
                />
                <MediaNavButton
                  direction="next"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextImage();
                  }}
                />
                <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 space-x-2">
                  {eventImages.map((_: string, index: number) => (
                    <button
                      type="button"
                      key={index}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentImageIndex(index);
                      }}
                      className={`h-2.5 w-2.5 cursor-pointer transition-colors ${
                        index === currentImageIndex
                          ? MEDIA_DOT_ACTIVE_CLASS
                          : MEDIA_DOT_IDLE_CLASS
                      }`}
                    />
                  ))}
                </div>
              </>
            )}

            {currentImageUrl !== DEFAULT_IMAGE && (
              <div className="absolute inset-0 z-[3] hidden items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/20 sm:flex">
                <div className="rounded-md bg-black/50 px-3 py-1 text-sm font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  Нажмите для увеличения
                </div>
              </div>
            )}
            </EventHeroMedia>
          </div>

          <div className="flex w-full flex-col justify-center p-4 sm:p-6 lg:p-8">
            {isAuth && canManageEvent && !isEventCancelled ? (
              <div className="mb-5">
                {isDesktop ? (
                  <div className="flex w-full flex-row flex-wrap items-center gap-2">
                    {showAdminButton ? (
                      <Button
                        asChild
                        className="h-8 bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
                        title={
                          isEventFinished
                            ? "Просмотр этапов и награждения завершённого соревнования"
                            : undefined
                        }
                      >
                        <Link
                          href={
                            isEventFinished
                              ? `/admin/${id}/awards`
                              : `/admin/${id}`
                          }
                        >
                          <Scale className="h-4 w-4" />
                          {isEventFinished
                            ? "Награждение и итоги"
                            : "Администрировать"}
                        </Link>
                      </Button>
                    ) : null}
                    <EventCardActions
                      variant="toolbar"
                      event={manageEventProps}
                      onChanged={() => void handleManageChanged()}
                    />
                  </div>
                ) : (
                  <EventCardActions
                    variant="sheet"
                    adminHref={
                      showAdminButton
                        ? isEventFinished
                          ? `/admin/${id}/awards`
                          : `/admin/${id}`
                        : undefined
                    }
                    adminLabel={
                      isEventFinished
                        ? "Награждение и итоги"
                        : "Администрировать"
                    }
                    event={manageEventProps}
                    onChanged={() => void handleManageChanged()}
                  />
                )}
              </div>
            ) : null}
            <h1 className="mb-4 text-2xl font-bold break-words text-foreground sm:text-3xl lg:text-4xl">
              {event.title}
            </h1>

            <div className="mb-6 space-y-3 text-foreground/80">
              <p className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0" />
                {formatDate(event.date)}
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="min-w-0 break-words">{event.location}</span>
              </p>
              <p className="flex items-start gap-2">
                <Users className="mt-0.5 h-4 w-4 shrink-0" />
                {participantsCountLoading ? (
                  <span
                    className="mt-0.5 inline-block h-4 w-28 animate-pulse rounded bg-foreground/10"
                    aria-hidden
                  />
                ) : participantsCount === 0 ? (
                  "Пока никто не записался"
                ) : (
                  participantsLabel(participantsCount)
                )}
              </p>
            </div>

            <div className="flex w-full flex-col gap-3">
              <EventStatusBadge event={event} />
              {!registrationClosed ? (
                <>
                  {registrationActions}
                  {isRegistered && profileIncomplete ? (
                    <NoticeBanner
                      variant="recommended"
                      className="w-full"
                      message="Заполните данные в личном кабинете."
                      href={accountHref(`/events/${id}`)}
                    />
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
          </div>

        <div className={`mt-6 rounded-lg p-4 sm:mt-8 sm:p-6 lg:p-8 ${EVENT_PAGE_SURFACE_CLASS}`}>
          <h2 className="mb-4 text-xl font-semibold text-foreground sm:text-2xl">
            Описание
          </h2>
          {event.description ? (
            <p className="leading-relaxed whitespace-pre-wrap text-foreground/80">
              {event.description}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Описание пока не добавлено
            </p>
          )}
        </div>

        {canManageEvent && (
          <div className={`mt-6 rounded-lg p-4 sm:mt-8 sm:p-6 lg:p-8 ${EVENT_PAGE_SURFACE_CLASS}`}>
            <h2 className="mb-4 text-xl font-semibold text-foreground sm:mb-6 sm:text-2xl">
              Зарегистрированные участники
              {managerParticipantsData !== null ? (
                <span className="ml-2 font-normal text-muted-foreground">
                  ({managerParticipantsData.length})
                </span>
              ) : null}
            </h2>
            {managerParticipantsData === null ? (
              <ul className="divide-y divide-foreground/10">
                {Array.from({ length: 4 }, (_, index) => (
                  <li
                    key={index}
                    className="flex items-center gap-2.5 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-foreground/10" />
                    <div className="h-4 w-48 animate-pulse rounded bg-foreground/10" />
                  </li>
                ))}
              </ul>
            ) : managerParticipantsData.length === 0 ? (
              <p className="py-2 text-muted-foreground">
                Пока никто не записался
              </p>
            ) : (
              <ul className="divide-y divide-foreground/10">
                {managerParticipantsData.map((participant: EventParticipant) => {
                  const displayName = participant.name || "Без имени";
                  return (
                    <li key={participant.id}>
                      <Link
                        href={`/profile/${participant.id}`}
                        className="-mx-1.5 flex min-w-0 items-center gap-2.5 rounded-md px-1.5 py-2.5 hover:bg-foreground/[0.06]"
                      >
                        <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full ring-1 ring-black/15 dark:ring-white/20">
                          <Image
                            src={resolveMediaSrc(participant.avatar)}
                            alt={displayName}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <span className="min-w-0 break-words text-sm font-medium text-foreground">
                          {displayName}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <ConfirmModal
        open={isUnregisterModalOpen}
        onOpenChange={setIsUnregisterModalOpen}
        title="Отменить запись?"
        description={
          <>
            Запись на «
            <span className="font-medium text-foreground">{event.title}</span>»
            будет отменена.
          </>
        }
        cancelLabel="Остаться"
        confirmLabel="Отменить запись"
        confirmPendingLabel="Отмена…"
        pending={isUnregistering}
        variant="destructive"
        onConfirm={() => void handleUnregister()}
      />

      {isImageModalOpen ? (
        <EventImageLightbox
          images={eventImages}
          index={modalImageIndex ?? currentImageIndex}
          alt={event.title}
          onClose={() => {
            setIsImageModalOpen(false);
            setModalImageIndex(null);
          }}
          onIndexChange={setModalImageIndex}
        />
      ) : null}
    </>
  );
};

export default Event;
