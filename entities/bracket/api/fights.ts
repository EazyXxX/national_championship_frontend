import { apiFetch } from "@/shared/api/http";
import { mapGender } from "@/shared/lib/mapGender";
import type { FightDto } from "../model/types";

export type { FightDto };

function mapFight(fight: FightDto): FightDto {
  if (!fight.bracket?.weightCategory) return fight;
  return {
    ...fight,
    bracket: {
      ...fight.bracket,
      weightCategory: {
        ...fight.bracket.weightCategory,
        gender: mapGender(fight.bracket.weightCategory.gender),
      },
    },
  };
}

export async function getFight(id: string): Promise<FightDto> {
  const fight = await apiFetch<FightDto>(`/fights/${id}`);
  return mapFight(fight);
}

export async function getEventFights(
  eventId: string,
  params?: { matId?: string; bracketId?: string; status?: string },
): Promise<FightDto[]> {
  const search = new URLSearchParams();
  if (params?.matId) search.set("matId", params.matId);
  if (params?.bracketId) search.set("bracketId", params.bracketId);
  if (params?.status) search.set("status", params.status);
  const qs = search.toString();
  const list = await apiFetch<FightDto[]>(
    `/events/${eventId}/fights${qs ? `?${qs}` : ""}`,
  );
  return (list ?? []).map(mapFight);
}

export async function startFight(id: string): Promise<FightDto> {
  return mapFight(
    await apiFetch<FightDto>(`/fights/${id}/start`, { method: "POST" }),
  );
}

export async function pauseFight(id: string): Promise<FightDto> {
  return mapFight(
    await apiFetch<FightDto>(`/fights/${id}/pause`, { method: "POST" }),
  );
}

export async function resumeFight(id: string): Promise<FightDto> {
  return mapFight(
    await apiFetch<FightDto>(`/fights/${id}/resume`, { method: "POST" }),
  );
}

export async function completeFight(id: string): Promise<FightDto> {
  return mapFight(
    await apiFetch<FightDto>(`/fights/${id}/complete`, { method: "POST" }),
  );
}

export async function updateFightScores(
  id: string,
  body: {
    participant1Score?: number;
    participant2Score?: number;
    participant1Penalty?: number;
    participant2Penalty?: number;
    participant1Submission?: boolean;
    participant2Submission?: boolean;
  },
): Promise<FightDto> {
  return mapFight(
    await apiFetch<FightDto>(`/fights/${id}/scores`, {
      method: "PATCH",
      body,
    }),
  );
}

export async function assignFightJudge(
  id: string,
  judgeId: string | null,
): Promise<FightDto> {
  return mapFight(
    await apiFetch<FightDto>(`/fights/${id}/judge`, {
      method: "PATCH",
      body: { judgeId },
    }),
  );
}

/** Adds fight clock time by decreasing totalPausedDuration. */
export async function adjustFightPausedDuration(
  id: string,
  seconds: number,
): Promise<FightDto> {
  return mapFight(
    await apiFetch<FightDto>(`/fights/${id}/paused-duration`, {
      method: "PATCH",
      body: { seconds },
    }),
  );
}
