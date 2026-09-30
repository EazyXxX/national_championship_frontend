import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { getQueryClient, queryKeys } from "@/shared/lib/query";
import type { EventDto, EventParticipant } from "../model/types";
import { withCoverFirst } from "../lib/orderEventGallery";

export type { EventDto, EventParticipant };

export type EventImageDto = {
  id: string;
  imageUrl: string;
  eventId: string;
};

export type CreateEventInput = {
  title: string;
  description?: string | null;
  date: string;
  location: string;
  imageUrl?: string | null;
};

export type UpdateEventInput = Partial<CreateEventInput>;

export function mapEvent(
  raw: EventDto & {
    images?: Array<{ id?: string; imageUrl: string; eventId?: string }>;
  },
): EventDto {
  const images: EventImageDto[] = (raw.images ?? []).flatMap((image) => {
    if (!image.id || !image.imageUrl) return [];
    return [
      {
        id: image.id,
        imageUrl: image.imageUrl,
        eventId: image.eventId ?? raw.id,
      },
    ];
  });
  const fromField = (raw.imageUrls ?? []).filter(Boolean);
  const unorderedUrls =
    fromField.length > 0 ? fromField : images.map((image) => image.imageUrl);
  const cover = raw.imageUrl || unorderedUrls[0] || null;
  const orderedImages = withCoverFirst(
    images,
    cover,
    (image) => image.imageUrl,
  );
  const imageUrls = withCoverFirst(unorderedUrls, cover, (url) => url);
  return {
    ...raw,
    title: raw.title?.trim() || "Без названия",
    images: orderedImages,
    imageUrls,
    imageUrl: cover,
  };
}

/**
 * Один цикл обновления кэша на одно логическое изменение события.
 *
 * Вызывается только терминальной мутацией. Составное сохранение карточки
 * (удаление старых картинок → загрузка новых → PATCH полей) — это одно действие
 * пользователя: пока каждый шаг инвалидировал кэш сам, одно нажатие «Сохранить»
 * давало столько же волн refetch, сколько было шагов, — список и деталь
 * перезапрашивались повторно, модалка перерисовывалась несколько раз, а на сервер
 * уходило несколько одинаковых ревалидаций.
 */
async function refreshEventQueries(updated?: EventDto | null): Promise<void> {
  const client = getQueryClient();
  if (updated) {
    // Ответ мутации — уже итоговое состояние события (включая галерею в новом
    // порядке): кладём его в кэш детали, поэтому страница события показывает
    // правку сразу и без повторного GET.
    client.setQueryData(queryKeys.events.detail(updated.id), mapEvent(updated));
    // Список перезапрашиваем всегда: в каталоге меняются название, обложка и
    // порядок карточек.
    await client.invalidateQueries({ queryKey: queryKeys.events.listAll });
  } else {
    // События больше нет, поэтому деталь и оба списка неизвестны: `all`
    // покрывает и то и другое.
    await client.invalidateQueries({ queryKey: queryKeys.events.all });
  }
  await revalidateEventPages();
}

/**
 * ISR-страницы (каталог, детали) перерисовываются на сервере сразу, а не через
 * 60 с: обложка/название меняются на первой же перезагрузке. Fire-and-forget:
 * сбой ревалидации не мешает мутации (ISR догонит сам).
 */
async function revalidateEventPages(): Promise<void> {
  try {
    await fetch("/api/revalidate", {
      method: "POST",
      headers: { "x-requested-with": "nc-frontend" },
    });
  } catch {
    // игнорируем — см. комментарий выше
  }
}

export async function getEvents(options?: {
  archived?: boolean;
}): Promise<EventDto[]> {
  const response = await apiFetch<EventDto[] | PaginatedEventsEnvelope>(
    endpoints.events.list(
      options?.archived === true ? { archived: true } : undefined,
    ),
    { auth: false },
  );
  // Бэкенд исторически возвращал голый массив, теперь — конверт пагинации.
  // Толерантность к обеим формам: порядок деплоя бэкенда и фронта не важен.
  const list = Array.isArray(response) ? response : (response?.items ?? []);
  return (list ?? []).map(mapEvent);
}

/** Конверт пагинации `GET /events` (items/page/limit/total/hasMore). */
export type PaginatedEventsEnvelope = {
  items?: EventDto[] | null;
};

export async function getEvent(eventId: string): Promise<EventDto> {
  const event = await apiFetch<EventDto>(endpoints.events.byId(eventId), {
    auth: false,
  });
  return mapEvent(event);
}

export async function createEvent(input: CreateEventInput): Promise<EventDto> {
  const created = await apiFetch<EventDto>(endpoints.events.list(), {
    method: "POST",
    body: input,
  });
  await refreshEventQueries(created);
  return mapEvent(created);
}

export async function updateEvent(
  eventId: string,
  input: UpdateEventInput,
): Promise<EventDto> {
  const updated = await apiFetch<EventDto>(endpoints.events.byId(eventId), {
    method: "PATCH",
    body: input,
  });
  await refreshEventQueries(updated);
  return mapEvent(updated);
}

export async function deleteEvent(eventId: string): Promise<void> {
  await apiFetch<void>(endpoints.events.byId(eventId), { method: "DELETE" });
  await refreshEventQueries();
}

export async function archiveEvent(eventId: string): Promise<EventDto> {
  const archived = await apiFetch<EventDto>(endpoints.events.archive(eventId), {
    method: "POST",
  });
  await refreshEventQueries(archived);
  return mapEvent(archived);
}

export async function cancelEvent(eventId: string): Promise<EventDto> {
  const cancelled = await apiFetch<EventDto>(endpoints.events.cancel(eventId), {
    method: "POST",
  });
  await refreshEventQueries(cancelled);
  return mapEvent(cancelled);
}

export async function unarchiveEvent(eventId: string): Promise<EventDto> {
  const restored = await apiFetch<EventDto>(
    endpoints.events.unarchive(eventId),
    { method: "POST" },
  );
  await refreshEventQueries(restored);
  return mapEvent(restored);
}

export async function confirmEventWeighing(
  eventId: string,
  confirmed: boolean,
): Promise<EventDto> {
  const updated = await apiFetch<EventDto>(
    endpoints.events.confirmWeighing(eventId),
    {
      method: "POST",
      body: { confirmed },
    },
  );
  await refreshEventQueries(updated);
  return mapEvent(updated);
}

export async function startEvent(eventId: string): Promise<EventDto> {
  const started = await apiFetch<EventDto>(endpoints.events.start(eventId), {
    method: "POST",
  });
  await refreshEventQueries(started);
  return mapEvent(started);
}

export async function endEvent(eventId: string): Promise<EventDto> {
  const ended = await apiFetch<EventDto>(endpoints.events.end(eventId), {
    method: "POST",
  });
  await refreshEventQueries(ended);
  return ended;
}

export async function listEventImages(
  eventId: string,
): Promise<EventImageDto[]> {
  return apiFetch<EventImageDto[]>(endpoints.events.images(eventId), {
    auth: false,
  });
}

export async function uploadEventImage(
  eventId: string,
  file: File,
): Promise<EventImageDto> {
  const formData = new FormData();
  formData.append("file", file);
  const image = await apiFetch<EventImageDto>(
    endpoints.events.uploadImage(eventId),
    {
      method: "POST",
      body: formData,
    },
  );
  // Кэш здесь не трогаем: это шаг составного сохранения (см. выше).
  return image;
}

export async function removeEventImage(
  eventId: string,
  imageId: string,
): Promise<void> {
  await apiFetch<void>(endpoints.events.image(eventId, imageId), {
    method: "DELETE",
  });
  // Кэш здесь не трогаем: это шаг составного сохранения (см. выше).
}
