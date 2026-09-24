import { isByeFight } from "@/entities/bracket";
import type { FightDto, MatDto } from "@/entities/bracket";

export type Fight = FightDto & {
  bracket: NonNullable<FightDto["bracket"]> & {
    weightCategory: NonNullable<
      NonNullable<FightDto["bracket"]>["weightCategory"]
    >;
  };
};

export type MatView = {
  id: string;
  name: string;
  number: number;
  fights: Fight[];
  judges: MatDto["judges"];
};

/** «Сидоров А.» — компактнее для плотных списков. */
export function fighterCompact(participant: FightDto["participant1"]): string {
  if (!participant) return "TBD";
  const initial = participant.firstName?.[0]
    ? ` ${participant.firstName[0]}.`
    : "";
  return `${participant.lastName}${initial}`;
}

export function fighterFull(participant: FightDto["participant1"]): string {
  if (!participant) return "TBD";
  return `${participant.lastName} ${participant.firstName}`;
}

export function isActionableFight(fight: FightDto): boolean {
  if (isByeFight(fight)) return false;
  if (!fight.participant1 || !fight.participant2) return false;
  return (
    fight.status === "SCHEDULED" ||
    fight.status === "IN_PROGRESS" ||
    fight.status === "PAUSED"
  );
}

/**
 * Бой дошёл до результата — его место в «Завершённых» на ковре.
 * Не путать с `!isActionableFight`: SCHEDULED-бой, ждущий победителя
 * предыдущего круга, ещё ничего не сыграл — его на ковре не показываем
 * (полная структура — на вкладке «Сетки»).
 */
export function isFinishedFight(fight: FightDto): boolean {
  if (isByeFight(fight)) return false;
  return fight.status === "COMPLETED" || fight.status === "CANCELLED";
}

export function isLiveFight(fight: FightDto): boolean {
  return (
    isActionableFight(fight) &&
    (fight.status === "IN_PROGRESS" || fight.status === "PAUSED")
  );
}

export function matchupTitle(fight: FightDto): string {
  if (isByeFight(fight)) {
    const winner = fight.participant1 ?? fight.participant2;
    return winner ? `${fighterFull(winner)} · автопроход` : "Автопроход";
  }
  return `${fighterFull(fight.participant1)} vs ${fighterFull(fight.participant2)}`;
}

export function judgeCompactName(
  assignment: NonNullable<MatDto["judges"]>[number],
): string {
  const { lastName, firstName } = assignment.judge;
  const initial = firstName?.[0];
  return [lastName, initial ? `${initial}.` : null].filter(Boolean).join(" ");
}

export function judgesSummary(judges: MatDto["judges"]): string {
  const names = (judges ?? []).map(judgeCompactName).filter(Boolean);

  if (names.length === 0) return "Судьи не назначены";
  if (names.length <= 2) return names.join(", ");
  return `${names.slice(0, 2).join(", ")} +${names.length - 2}`;
}

function matActivityRank(mat: MatView): number {
  if (mat.fights.some(isLiveFight)) return 0;
  if (mat.fights.some(isActionableFight)) return 1;
  return 2;
}

export function buildMatsWithFights(
  mats: MatDto[] | null | undefined,
  fights: FightDto[] | null | undefined,
): MatView[] {
  const fightList = fights ?? [];
  const views = (mats ?? []).map((mat) => ({
    id: mat.id,
    name: mat.name,
    number: mat.number,
    judges: mat.judges ?? [],
    fights: fightList
      .filter((f) => f.mat?.id === mat.id)
      .map((f) => f as Fight)
      .sort((a, b) => {
        const ta = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
        const tb = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
        return ta - tb || a.round - b.round || a.position - b.position;
      }),
  }));

  return views.sort((a, b) => {
    const rank = matActivityRank(a) - matActivityRank(b);
    if (rank !== 0) return rank;
    return a.number - b.number;
  });
}
