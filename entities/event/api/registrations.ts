import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { getQueryClient, queryKeys } from "@/shared/lib/query";
import { startOfDay, startOfToday } from "date-fns";
import { getEventStatus } from "../lib/eventStatus";
import type { EventImageDto } from "./events";
import type { EventParticipant } from "../model/types";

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
    isOver?: boolean;
    archivedAt?: string | null;
    cancelledAt?: string | null;
  };
};

export type EventRegistrationWithUser = EventRegistrationDto & {
  user: NonNullable<EventRegistrationDto["user"]>;
};

function invalidateEventRegistrations(eventId?: string) {
  const client = getQueryClient();
  if (eventId) {
    void client.invalidateQueries({
      queryKey: queryKeys.eventRegistrations.byEvent(eventId),
    });
    return;
  }
  void client.invalidateQueries({
    queryKey: queryKeys.eventRegistrations.all,
  });
}

export async function registerForEvent(
  eventId: string,
): Promise<EventRegistrationDto> {
  const created = await apiFetch<EventRegistrationDto>(
    endpoints.eventRegistrations.register(eventId),
    { method: "POST" },
  );
  invalidateEventRegistrations(eventId);
  return created;
}

export async function unregisterFromEvent(eventId: string): Promise<void> {
  await apiFetch<void>(endpoints.eventRegistrations.unregisterMe(eventId), {
    method: "DELETE",
  });
  invalidateEventRegistrations(eventId);
}

export async function getMyEventRegistration(
  eventId: string,
): Promise<EventRegistrationDto | null> {
  return apiFetch<EventRegistrationDto | null>(
    endpoints.eventRegistrations.myByEvent(eventId),
  );
}

export async function getMyEventRegistrations(
  page = 1,
  limit = 50,
): Promise<EventRegistrationDto[]> {
  const list = await apiFetch<EventRegistrationDto[]>(
    endpoints.eventRegistrations.my({ page, limit }),
  );
  return (list ?? []).filter((registration) => {
    if (!registration.event) return false;
    const status = getEventStatus({
      isOver: registration.event.isOver,
      archivedAt: registration.event.archivedAt,
      cancelledAt: registration.event.cancelledAt,
    });
    // Hide finished, archived and cancelled events from "My registrations".
    if (status === "finished" || status === "cancelled") return false;
    // Fallback for events whose date already passed but weren't explicitly
    // marked as over — treat them as finished as well.
    if (
      registration.event.date &&
      startOfDay(new Date(registration.event.date)) < startOfToday()
    ) {
      return false;
    }
    return true;
  });
}

export async function getPublicEventParticipantsCount(
  eventId: string,
): Promise<{ eventId: string; count: number }> {
  return apiFetch<{ eventId: string; count: number }>(
    endpoints.eventRegistrations.publicCount(eventId),
    { auth: false },
  );
}

export async function listEventParticipantSummaries(
  eventId: string,
): Promise<EventParticipant[]> {
  const list = await apiFetch<EventParticipant[]>(
    endpoints.eventRegistrations.participantSummaries(eventId),
  );
  return list ?? [];
}

export async function getEventRegistrationsByEvent(
  eventId: string,
): Promise<EventRegistrationWithUser[]> {
  const list = await apiFetch<EventRegistrationDto[]>(
    endpoints.eventRegistrations.byEvent(eventId, { page: 1, limit: 500 }),
  );
  return (list ?? []).filter(
    (registration): registration is EventRegistrationWithUser =>
      Boolean(registration.user),
  );
}

export async function updateEventRegistration(
  registrationId: string,
  input: { isPaid?: boolean },
  eventId?: string,
): Promise<EventRegistrationDto> {
  const updated = await apiFetch<EventRegistrationDto>(
    endpoints.eventRegistrations.byId(registrationId),
    { method: "PATCH", body: input },
  );
  invalidateEventRegistrations(eventId);
  return updated;
}
