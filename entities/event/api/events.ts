import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { getQueryClient, queryKeys } from "@/shared/lib/query";
import type { EventDto, EventParticipant } from "../model/types";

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
  const imageUrls =
    fromField.length > 0 ? fromField : images.map((image) => image.imageUrl);
  return {
    ...raw,
    title: raw.title?.trim() || "Без названия",
    images,
    imageUrls,
    imageUrl: raw.imageUrl || imageUrls[0] || null,
  };
}

function invalidateEventQueries() {
  void getQueryClient().invalidateQueries({ queryKey: queryKeys.events.all });
}

export async function getEvents(): Promise<EventDto[]> {
  const list = await apiFetch<EventDto[]>(endpoints.events.list, { auth: false });
  return (list ?? []).map(mapEvent);
}

export async function getEvent(eventId: string): Promise<EventDto> {
  const event = await apiFetch<EventDto>(endpoints.events.byId(eventId), {
    auth: false,
  });
  return mapEvent(event);
}

export async function createEvent(input: CreateEventInput): Promise<EventDto> {
  const created = await apiFetch<EventDto>(endpoints.events.list, {
    method: "POST",
    body: input,
  });
  invalidateEventQueries();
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
  invalidateEventQueries();
  return mapEvent(updated);
}

export async function deleteEvent(eventId: string): Promise<void> {
  await apiFetch<void>(endpoints.events.byId(eventId), { method: "DELETE" });
  invalidateEventQueries();
}

export async function endEvent(eventId: string): Promise<EventDto> {
  const ended = await apiFetch<EventDto>(endpoints.events.end(eventId), {
    method: "POST",
  });
  invalidateEventQueries();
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
  invalidateEventQueries();
  return image;
}

export async function removeEventImage(
  eventId: string,
  imageId: string,
): Promise<void> {
  await apiFetch<void>(endpoints.events.image(eventId, imageId), {
    method: "DELETE",
  });
  invalidateEventQueries();
}
