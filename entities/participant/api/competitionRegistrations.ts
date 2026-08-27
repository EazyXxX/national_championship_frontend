import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { mapGender } from "@/shared/lib/mapGender";
import type { CompetitionRegistrationDto } from "../model/types";

function mapRegistration(
  raw: CompetitionRegistrationDto,
): CompetitionRegistrationDto {
  return {
    ...raw,
    participant: {
      ...raw.participant,
      gender: mapGender(raw.participant?.gender),
    },
    weightCategory: {
      ...raw.weightCategory,
      gender: mapGender(raw.weightCategory?.gender),
      ageGroup: raw.weightCategory?.ageGroup ?? {
        id: "",
        name: "",
        minAge: 0,
        maxAge: 0,
      },
      discipline: raw.weightCategory?.discipline ?? {
        id: "",
        name: "",
        displayName: "",
      },
    },
  };
}

export async function getCompetitionRegistrationsByEvent(
  eventId: string,
): Promise<CompetitionRegistrationDto[]> {
  const list = await apiFetch<CompetitionRegistrationDto[]>(
    endpoints.competitionRegistrations.byEvent(eventId),
  );
  return (list ?? []).map(mapRegistration);
}

export async function registerForCompetition(input: {
  participantId: string;
  eventId: string;
  weightCategoryId: string;
}): Promise<CompetitionRegistrationDto> {
  return apiFetch<CompetitionRegistrationDto>(
    endpoints.competitionRegistrations.list,
    {
      method: "POST",
      body: input,
    },
  );
}

export async function updateCompetitionRegistration(
  id: string,
  input: { weightCategoryId?: string; isPaid?: boolean },
): Promise<CompetitionRegistrationDto> {
  return apiFetch<CompetitionRegistrationDto>(
    endpoints.competitionRegistrations.byId(id),
    {
      method: "PATCH",
      body: input,
    },
  );
}

export async function updateCompetitionRegistrationStatus(
  id: string,
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED",
): Promise<CompetitionRegistrationDto> {
  return apiFetch<CompetitionRegistrationDto>(
    endpoints.competitionRegistrations.status(id),
    {
      method: "PATCH",
      body: { status },
    },
  );
}

export async function unregisterFromCompetition(id: string): Promise<void> {
  await apiFetch<void>(endpoints.competitionRegistrations.byId(id), {
    method: "DELETE",
  });
}
