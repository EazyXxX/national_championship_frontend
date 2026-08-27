import { apiFetch } from "@/shared/api/http";
import type { EventDto } from "../model/types";

export type { EventDto };

export async function getEvent(eventId: string): Promise<EventDto> {
  return apiFetch<EventDto>(`/events/${eventId}`, { auth: false });
}

export async function endEvent(eventId: string): Promise<EventDto> {
  return apiFetch<EventDto>(`/events/${eventId}/end`, { method: "POST" });
}

export async function getEventRegistrationsByEvent(
  eventId: string,
): Promise<unknown[]> {
  const list = await apiFetch<unknown[]>(
    `/eventRegistrations/event/${eventId}?page=1&limit=500`,
  );
  return list ?? [];
}

export async function getCompetitionRegistrationsByEvent(
  eventId: string,
): Promise<unknown[]> {
  const list = await apiFetch<unknown[]>(
    `/competition-registrations/event/${eventId}`,
  );
  return list ?? [];
}
