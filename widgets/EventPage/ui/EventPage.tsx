"use client";

import {
  getMyEventRegistration,
  listPublicEventParticipants,
  registerForEvent,
  unregisterFromEvent,
  useEvent,
  type EventParticipant,
} from "@/entities/event";
import { useMe, usePermissionsStore } from "@/entities/user";
import { EditEventModal } from "@/features/manage-event";
import { ApiError } from "@/shared/api/http";
import { normalizeMediaUrl } from "@/shared/config/api";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import { formatDate } from "@/shared/lib/date/formatDate";
import { DEFAULT_IMAGE, isValidImageUrl } from "@/shared/lib/media/imageUrl";
import { Button } from "@/shared/ui/button";
import { Loader } from "@/shared/ui/loader";
import { Modal } from "@/shared/ui/modal";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pencil,
  Scale,
  Users,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";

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
  const id = params?.id as string;
  const [isUnregisterModalOpen, setIsUnregisterModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [modalImageIndex, setModalImageIndex] = useState<number | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isUnregistering, setIsUnregistering] = useState(false);
  const [optimisticRegistered, setOptimisticRegistered] = useState<
    boolean | null
  >(null);
  const [optimisticNeedsPayment, setOptimisticNeedsPayment] = useState<
    boolean | null
  >(null);

  const { isAuth } = usePermissionsStore();
  const { me } = useMe();

  const {
    data: event,
    loading: eventLoading,
    error: eventError,
    refetch: refetchEvent,
  } = useEvent(id);

  const {
    data: participantsData,
    loading: participantsLoading,
    refetch: refetchParticipants,
  } = useAsyncResource(() => listPublicEventParticipants(id), [id], {
    enabled: Boolean(id),
  });

  const {
    data: myRegistration,
    refetch: refetchMyRegistration,
  } = useAsyncResource(() => getMyEventRegistration(id), [id, isAuth], {
    enabled: Boolean(id) && isAuth,
  });

  const currentUserId = me?.id;
  const canManageEvent = Boolean(me?.isAdmin || me?.isSuperAdmin);

  const participants = participantsData ?? [];

  const getEventImages = () => {
    const imgs = (event?.imageUrls || [])
      .map((url: string) => normalizeMediaUrl(url))
      .filter((url: string | null): url is string => Boolean(url))
      .filter(isValidImageUrl);
    if (imgs.length > 0) return imgs;
    const mainImage = normalizeMediaUrl(event?.imageUrl);
    if (mainImage && isValidImageUrl(mainImage)) return [mainImage];
    return [DEFAULT_IMAGE];
  };
  const eventImages = getEventImages();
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

  const refetchRegistrationState = async () => {
    await Promise.all([refetchParticipants(), refetchMyRegistration()]);
  };

  const handleRegister = async () => {
    setIsRegistering(true);
    try {
      await registerForEvent(id);
      setOptimisticRegistered(true);
      setOptimisticNeedsPayment(true);
      toast("Успешно! ✅", { description: "Вы зарегистрированы на событие." });
      await refetchRegistrationState();
      setOptimisticRegistered(null);
      setOptimisticNeedsPayment(null);
    } catch (error) {
      setOptimisticRegistered(null);
      setOptimisticNeedsPayment(null);
      const message =
        error instanceof ApiError
          ? error.message
          : "Не удалось зарегистрироваться на событие.";
      toast("Ошибка", { description: message });
    } finally {
      setIsRegistering(false);
    }
  };

  const handleUnregister = async () => {
    setIsUnregistering(true);
    try {
      await unregisterFromEvent(id);
      setIsUnregisterModalOpen(false);
      setOptimisticRegistered(false);
      setOptimisticNeedsPayment(false);
      toast("Успешно! ✅", { description: "Регистрация на событие отменена." });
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
      toast("Ошибка", { description: message });
    } finally {
      setIsUnregistering(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsImageModalOpen(false);
        setModalImageIndex(null);
      } else if (isImageModalOpen && hasMultipleImages) {
        if (modalImageIndex !== null) {
          if (e.key === "ArrowLeft") {
            setModalImageIndex(
              modalImageIndex === 0
                ? eventImages.length - 1
                : modalImageIndex - 1,
            );
          } else if (e.key === "ArrowRight") {
            setModalImageIndex(
              modalImageIndex === eventImages.length - 1
                ? 0
                : modalImageIndex + 1,
            );
          }
        }
      }
    };

    if (isImageModalOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [
    isImageModalOpen,
    hasMultipleImages,
    modalImageIndex,
    eventImages.length,
  ]);

  const isRegistered =
    optimisticRegistered ??
    (Boolean(myRegistration) ||
      participants.some(
        (participant: EventParticipant) => participant.id === currentUserId,
      ));

  const needsPayment =
    optimisticNeedsPayment ?? myRegistration?.isPaid === false;

  if ((eventLoading && !event) || (participantsLoading && participantsData === null)) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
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

  const handleImageModalClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setIsImageModalOpen(false);
    }
  };

  const handlePayRegistration = () => {
    toast("Оплата в разработке", {
      description: "Функционал оплаты будет доступен в ближайшее время.",
      duration: 3000,
    });
  };

  const currentImageUrl = eventImages[currentImageIndex];
  const eventOver = event.isOver;

  return (
    <div className="py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-lg bg-white shadow-lg dark:bg-gray-800">
          <div className="flex flex-col xl:flex-row">
            <div className="w-full xl:w-1/2">
              <div
                className={`group relative h-72 w-full sm:h-96 ${currentImageUrl !== DEFAULT_IMAGE ? "cursor-pointer" : ""}`}
                onClick={() => {
                  if (currentImageUrl !== DEFAULT_IMAGE) {
                    setIsImageModalOpen(true);
                    setModalImageIndex(currentImageIndex);
                  }
                }}
              >
                <Image
                  src={currentImageUrl}
                  alt={event.title}
                  fill
                  className={`object-cover transition-opacity ${currentImageUrl !== DEFAULT_IMAGE ? "group-hover:opacity-90" : ""}`}
                  priority
                  onError={() => {
                    if (currentImageUrl !== DEFAULT_IMAGE) {
                      setCurrentImageIndex(0);
                    }
                  }}
                />

                {hasMultipleImages && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        prevImage();
                      }}
                      className="absolute top-1/2 left-2 z-10 -translate-y-1/2 cursor-pointer rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        nextImage();
                      }}
                      className="absolute top-1/2 right-2 z-10 -translate-y-1/2 cursor-pointer rounded-full bg-black/50 p-2 text-white transition-colors hover:bg-black/70"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}

                {currentImageUrl !== DEFAULT_IMAGE && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-all duration-200 group-hover:bg-black/20">
                    <div className="rounded bg-black/50 px-3 py-1 text-sm font-medium text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      Нажмите для увеличения
                    </div>
                  </div>
                )}
              </div>

              {hasMultipleImages && (
                <div className="flex justify-center space-x-2 py-4">
                  {eventImages.map((_: string, index: number) => (
                    <button
                      type="button"
                      key={index}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`h-3 w-3 cursor-pointer rounded-full transition-colors ${
                        index === currentImageIndex
                          ? "bg-blue-500"
                          : "bg-gray-300 dark:bg-gray-600"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex w-full flex-col justify-center p-6 sm:p-8 xl:w-1/2">
              {isAuth && canManageEvent && (
                <div className="mb-5 flex flex-wrap gap-2">
                  <Button
                    asChild
                    size="sm"
                    className="bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
                  >
                    <Link href={`/admin/${id}`}>
                      <Scale className="h-4 w-4" />
                      Администрировать
                    </Link>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setIsEditModalOpen(true)}
                    className="bg-neutral-200 text-neutral-900 hover:bg-neutral-300 dark:bg-white/12 dark:text-white dark:hover:bg-white/20"
                  >
                    <Pencil className="h-4 w-4" />
                    Редактировать
                  </Button>
                </div>
              )}
              <h1 className="mb-4 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl dark:text-white">
                {event.title}
              </h1>

              <div className="mb-6 space-y-3 text-gray-600 dark:text-gray-300">
                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 shrink-0" />
                  {formatDate(event.date)}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {event.location}
                </p>
                <p className="flex items-center gap-2">
                  <Users className="h-4 w-4 shrink-0" />
                  {participants.length === 0
                    ? "Пока никто не записался"
                    : participantsLabel(participants.length)}
                </p>
              </div>

              {eventOver ? (
                <span className="inline-flex w-fit items-center rounded-md bg-[var(--main-red)] px-2.5 py-1 text-xs font-semibold tracking-wide text-white uppercase">
                  Завершено
                </span>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  {!isAuth ? (
                    <Button
                      asChild
                      className="bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)] dark:text-white"
                    >
                      <Link href="/account">Войти, чтобы записаться</Link>
                    </Button>
                  ) : isRegistered ? (
                    <>
                      {needsPayment && (
                        <Button
                          type="button"
                          onClick={handlePayRegistration}
                          className="bg-emerald-600 text-white hover:bg-emerald-700 dark:text-white"
                        >
                          Оплатить регистрацию
                        </Button>
                      )}
                      <Button
                        type="button"
                        className="bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)] dark:text-white"
                        onClick={() => setIsUnregisterModalOpen(true)}
                      >
                        Отменить запись
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => void handleRegister()}
                      disabled={isRegistering}
                      className="bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)] dark:text-white"
                    >
                      {isRegistering ? "Запись…" : "Записаться"}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {event.description ? (
          <div className="mt-8 rounded-lg bg-white p-6 shadow-lg sm:p-8 dark:bg-gray-800">
            <h2 className="mb-4 text-2xl font-semibold text-gray-900 dark:text-white">
              Описание
            </h2>
            <p className="leading-relaxed whitespace-pre-wrap text-gray-600 dark:text-gray-300">
              {event.description}
            </p>
          </div>
        ) : null}

        {canManageEvent && (
          <div className="mt-8 rounded-lg bg-white p-6 shadow-lg sm:p-8 dark:bg-gray-800">
            <h2 className="mb-6 flex items-center justify-between text-2xl font-semibold text-gray-900 dark:text-white">
              <span>Зарегистрированные участники</span>
              <span className="text-lg font-normal text-gray-600 dark:text-gray-400">
                {participants.length}
              </span>
            </h2>
            {participants.length === 0 ? (
              <p className="py-2 text-gray-500 dark:text-gray-400">
                Пока никто не записался
              </p>
            ) : (
              <div className="space-y-3">
                {participants.map((participant: EventParticipant) => {
                  const displayName = participant.name || "Без имени";
                  return (
                    <Link
                      key={participant.id}
                      href={`/profile/${participant.id}`}
                      className="flex cursor-pointer items-center gap-4 rounded-lg bg-gray-50 p-4 transition-colors hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600"
                    >
                      <div className="relative h-12 w-12 overflow-hidden rounded-full">
                        <Image
                          src={
                            normalizeMediaUrl(participant.avatar) ||
                            "/pankr_mock.png"
                          }
                          alt={displayName}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <h3 className="font-medium text-gray-900 dark:text-white">
                        {displayName}
                      </h3>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        open={isUnregisterModalOpen}
        onOpenChange={setIsUnregisterModalOpen}
        title="Отменить запись?"
        contentClassName="max-w-md"
        footerClassName="flex-row justify-end gap-2"
        footer={
          <>
            <Button
              type="button"
              onClick={() => setIsUnregisterModalOpen(false)}
              disabled={isUnregistering}
              className="bg-neutral-200 text-neutral-900 hover:bg-neutral-300 dark:bg-white/12 dark:text-white dark:hover:bg-white/20"
            >
              Остаться
            </Button>
            <Button
              type="button"
              onClick={() => {
                void handleUnregister();
              }}
              disabled={isUnregistering}
              className="bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)] dark:text-white"
            >
              {isUnregistering ? "Отмена…" : "Отменить запись"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-foreground">
          Запись на «{event.title}» будет отменена.
        </p>
      </Modal>

      {isImageModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 p-4 backdrop-blur-sm dark:bg-black/90"
          onClick={handleImageModalClick}
        >
          <div className="group relative flex h-auto w-auto max-h-[95vh] max-w-[95vw] items-center justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsImageModalOpen(false);
                setModalImageIndex(null);
              }}
              className="fixed top-6 right-8 z-[100] cursor-pointer rounded-full bg-black/70 p-2 text-white transition-all duration-200 hover:bg-black/90 hover:opacity-80"
            >
              <X className="h-5 w-5" />
            </button>

            {hasMultipleImages && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (modalImageIndex !== null) {
                      setModalImageIndex(
                        modalImageIndex === 0
                          ? eventImages.length - 1
                          : modalImageIndex - 1,
                      );
                    }
                  }}
                  className="absolute top-1/2 left-4 z-10 -translate-y-1/2 cursor-pointer rounded-full bg-black/70 p-3 text-white opacity-0 transition-all group-hover:opacity-100 hover:bg-black/90 hover:opacity-100"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (modalImageIndex !== null) {
                      setModalImageIndex(
                        modalImageIndex === eventImages.length - 1
                          ? 0
                          : modalImageIndex + 1,
                      );
                    }
                  }}
                  className="absolute top-1/2 right-4 z-10 -translate-y-1/2 cursor-pointer rounded-full bg-black/70 p-3 text-white opacity-0 transition-all group-hover:opacity-100 hover:bg-black/90 hover:opacity-100"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}

            <Image
              src={eventImages[modalImageIndex ?? 0]}
              alt={event.title}
              width={1200}
              height={800}
              className="max-h-[90vh] max-w-full cursor-default rounded-lg bg-white/70 object-contain dark:bg-gray-800/20"
              priority
              onClick={(e) => e.stopPropagation()}
            />

            {hasMultipleImages && (
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 space-x-2">
                {eventImages.map((_: string, index: number) => (
                  <button
                    type="button"
                    key={index}
                    onClick={(e) => {
                      e.stopPropagation();
                      setModalImageIndex(index);
                    }}
                    className={`h-3 w-3 cursor-pointer rounded-full transition-colors ${
                      index === (modalImageIndex ?? 0)
                        ? "bg-white"
                        : "bg-white/50"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      <EditEventModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        eventId={event.id}
        eventName={event.title}
        initialData={{
          title: event.title,
          description: event.description || "",
          date: new Date(event.date).toISOString().slice(0, 16),
          location: event.location,
          imageUrl: event.imageUrl ?? "",
          imageUrls: event.imageUrls || [],
        }}
        onSuccess={() => {
          void refetchEvent();
        }}
      />
    </div>
  );
};

export default Event;
