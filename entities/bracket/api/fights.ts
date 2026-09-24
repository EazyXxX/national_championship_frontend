import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { mapGender } from "@/shared/lib/mapGender";
import { getQueryClient, queryKeys } from "@/shared/lib/query";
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

function cacheFight(fight: FightDto) {
  const client = getQueryClient();
  client.setQueryData(queryKeys.fights.detail(fight.id), fight);
  void client.invalidateQueries({
    predicate: (query) =>
      query.queryKey[0] === "fights" && query.queryKey[1] === "event",
  });
  // Бэкенд при завершении боя продвигает победителя в следующий круг и
  // досыпает участников в ждущие бои — без инвалидации сетка показывала
  // устаревшие пары до рефета страницы. eventId в FightDto нет, поэтому
  // инвалидируем все сетки: кэшей немного, перезагрузка дешёвая.
  void client.invalidateQueries({
    queryKey: queryKeys.brackets.all,
  });
}

function mutateFight(fight: FightDto) {
  const mapped = mapFight(fight);
  cacheFight(mapped);
  return mapped;
}

export async function getFight(id: string): Promise<FightDto> {
  const fight = await apiFetch<FightDto>(endpoints.fights.byId(id));
  return mapFight(fight);
}

export async function getEventFights(
  eventId: string,
  params?: { matId?: string; bracketId?: string; status?: string },
): Promise<FightDto[]> {
  const list = await apiFetch<FightDto[]>(
    endpoints.fights.byEvent(eventId, params),
  );
  return (list ?? []).map(mapFight);
}

export async function startFight(id: string): Promise<FightDto> {
  return mutateFight(
    await apiFetch<FightDto>(endpoints.fights.start(id), { method: "POST" }),
  );
}

export async function pauseFight(id: string): Promise<FightDto> {
  return mutateFight(
    await apiFetch<FightDto>(endpoints.fights.pause(id), { method: "POST" }),
  );
}

export async function resumeFight(id: string): Promise<FightDto> {
  return mutateFight(
    await apiFetch<FightDto>(endpoints.fights.resume(id), { method: "POST" }),
  );
}

export async function completeFight(id: string): Promise<FightDto> {
  return mutateFight(
    await apiFetch<FightDto>(endpoints.fights.complete(id), { method: "POST" }),
  );
}

export async function reopenFight(id: string): Promise<FightDto> {
  return mutateFight(
    await apiFetch<FightDto>(endpoints.fights.reopen(id), { method: "POST" }),
  );
}

export async function submitFightDecision(
  id: string,
  body: { winnerId: string; reason?: string },
): Promise<FightDto> {
  return mutateFight(
    await apiFetch<FightDto>(endpoints.fights.decision(id), {
      method: "POST",
      body,
    }),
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
  return mutateFight(
    await apiFetch<FightDto>(endpoints.fights.scores(id), {
      method: "PATCH",
      body,
    }),
  );
}

export async function assignFightJudge(
  id: string,
  judgeId: string | null,
): Promise<FightDto> {
  return mutateFight(
    await apiFetch<FightDto>(endpoints.fights.judge(id), {
      method: "PATCH",
      body: { judgeId },
    }),
  );
}

/** Adjusts fight clock via totalPausedDuration. Positive adds time (pause may go negative), negative subtracts (clock floored at 00:00). */
export async function adjustFightPausedDuration(
  id: string,
  seconds: number,
): Promise<FightDto> {
  return mutateFight(
    await apiFetch<FightDto>(endpoints.fights.pausedDuration(id), {
      method: "PATCH",
      body: { seconds },
    }),
  );
}
