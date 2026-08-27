import { apiFetch } from "@/shared/api/http";
import { getCompetitionRegistrationsByEvent as getCompetitionRegs } from "@/entities/participant/api/competitionRegistrations";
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

export type EventRegistrationDto = {
  id: string;
  createdAt: string;
  isPaid: boolean;
  eventId?: string;
  userId?: string;
  user?: {
    id: string;
    name: string | null;
    email: string;
    avatar: string | null;
    organization: string | null;
    gender: string | null;
    dateOfBirth: string | null;
  };
  event?: {
    id: string;
    title: string;
    date?: string;
    location?: string;
    imageUrl?: string | null;
    images?: EventImageDto[];
  };
};

/** Admin list by event always includes nested user. */
export type EventRegistrationWithUser = EventRegistrationDto & {
  user: NonNullable<EventRegistrationDto["user"]>;
};

function mapEvent(raw: EventDto & { images?: EventImageDto[] }): EventDto {
  const imageUrls =
    raw.imageUrls ??
    raw.images?.map((image) => image.imageUrl).filter(Boolean) ??
    [];
  return {
    ...raw,
    imageUrls,
  };
}

export async function getEvents(): Promise<EventDto[]> {
  const list = await apiFetch<EventDto[]>("/events", { auth: false });
  return (list ?? []).map(mapEvent);
}

export async function getEvent(eventId: string): Promise<EventDto> {
  const event = await apiFetch<EventDto>(`/events/${eventId}`, {
    auth: false,
  });
  return mapEvent(event);
}

export async function createEvent(input: CreateEventInput): Promise<EventDto> {
  const created = await apiFetch<EventDto>("/events", {
    method: "POST",
    body: input,
  });
  return mapEvent(created);
}

export async function updateEvent(
  eventId: string,
  input: UpdateEventInput,
): Promise<EventDto> {
  const updated = await apiFetch<EventDto>(`/events/${eventId}`, {
    method: "PATCH",
    body: input,
  });
  return mapEvent(updated);
}

export async function deleteEvent(eventId: string): Promise<void> {
  await apiFetch<void>(`/events/${eventId}`, { method: "DELETE" });
}

export async function endEvent(eventId: string): Promise<EventDto> {
  return apiFetch<EventDto>(`/events/${eventId}/end`, { method: "POST" });
}

export async function listEventImages(
  eventId: string,
): Promise<EventImageDto[]> {
  return apiFetch<EventImageDto[]>(`/events/${eventId}/images`, {
    auth: false,
  });
}

export async function uploadEventImage(
  eventId: string,
  file: File,
): Promise<EventImageDto> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<EventImageDto>(`/events/${eventId}/images/upload`, {
    method: "POST",
    body: formData,
  });
}

export async function removeEventImage(
  eventId: string,
  imageId: string,
): Promise<void> {
  await apiFetch<void>(`/events/${eventId}/images/${imageId}`, {
    method: "DELETE",
  });
}

export async function registerForEvent(
  eventId: string,
): Promise<EventRegistrationDto> {
  return apiFetch<EventRegistrationDto>(`/eventRegistrations/${eventId}`, {
    method: "POST",
  });
}

export async function unregisterFromEvent(eventId: string): Promise<void> {
  await apiFetch<void>(`/eventRegistrations/${eventId}/me`, {
    method: "DELETE",
  });
}

export async function getMyEventRegistration(
  eventId: string,
): Promise<EventRegistrationDto | null> {
  return apiFetch<EventRegistrationDto | null>(
    `/eventRegistrations/me/by-event/${eventId}`,
  );
}

export async function getMyEventRegistrations(
  page = 1,
  limit = 50,
): Promise<EventRegistrationDto[]> {
  return apiFetch<EventRegistrationDto[]>(
    `/eventRegistrations/me?page=${page}&limit=${limit}`,
  );
}

export async function listPublicEventParticipants(
  eventId: string,
): Promise<EventParticipant[]> {
  const list = await apiFetch<EventParticipant[]>(
    `/eventRegistrations/public/${eventId}/participants`,
    { auth: false },
  );
  return list ?? [];
}

export async function getEventRegistrationsByEvent(
  eventId: string,
): Promise<EventRegistrationWithUser[]> {
  const list = await apiFetch<EventRegistrationDto[]>(
    `/eventRegistrations/event/${eventId}?page=1&limit=500`,
  );
  return (list ?? []).filter(
    (registration): registration is EventRegistrationWithUser =>
      Boolean(registration.user),
  );
}

export async function getCompetitionRegistrationsByEvent(eventId: string) {
  return getCompetitionRegs(eventId);
}
