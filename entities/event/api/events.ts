import { apiFetch } from "@/shared/api/http";
import { mapGender } from "@/shared/lib/mapGender";
import { getCompetitionRegistrationsByEvent as getCompetitionRegs } from "@/entities/participant/api/competitionRegistrations";
import type { EventDto } from "../model/types";

export type { EventDto };

export type EventRegistrationDto = {
  id: string;
  createdAt: string;
  isPaid: boolean;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatar: string | null;
    organization: string | null;
    gender: string | null;
    dateOfBirth: string | null;
  };
  event: {
    id: string;
    title: string;
  };
};

export async function getEvent(eventId: string): Promise<EventDto> {
  return apiFetch<EventDto>(`/events/${eventId}`, { auth: false });
}

export async function endEvent(eventId: string): Promise<EventDto> {
  return apiFetch<EventDto>(`/events/${eventId}/end`, { method: "POST" });
}

function mapEventRegistration(raw: EventRegistrationDto): EventRegistrationDto {
  return {
    ...raw,
    isPaid: Boolean(raw.isPaid),
    user: {
      ...raw.user,
      gender: raw.user?.gender ? mapGender(raw.user.gender) : null,
    },
    event: raw.event ?? { id: "", title: "" },
  };
}

export async function getEventRegistrationsByEvent(
  eventId: string,
): Promise<EventRegistrationDto[]> {
  const list = await apiFetch<EventRegistrationDto[]>(
    `/eventRegistrations/event/${eventId}?page=1&limit=500`,
  );
  return (list ?? []).map(mapEventRegistration);
}

export async function getCompetitionRegistrationsByEvent(eventId: string) {
  return getCompetitionRegs(eventId);
}
