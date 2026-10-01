/**
 * Правило «следующего боя судьи» — единый источник истины для экрана ковров
 * (кнопка «Судить», порядок карточек) и списка событий (тап открывает бой
 * напрямую): ковры с живым боем, затем с судимым, внутри ранга — по номеру
 * ковра, бои ковра — по назначенному времени, затем по раунду и позиции.
 */

import type { FightDto, MatDto } from "../model/types";
import { isByeFight, isLiveStatus } from "./fightProgress";

/** Бои ковра — по назначенному времени, затем по раунду и позиции. */
export function compareFightsBySchedule(a: FightDto, b: FightDto): number {
  const ta = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
  const tb = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
  return ta - tb || a.round - b.round || a.position - b.position;
}

/** Пара определена, бой не завершён и не автопроход — его можно судить. */
export function isJudgeableFight(fight: FightDto): boolean {
  if (isByeFight(fight)) return false;
  if (!fight.participant1 || !fight.participant2) return false;
  return (
    fight.status === "SCHEDULED" ||
    fight.status === "IN_PROGRESS" ||
    fight.status === "PAUSED"
  );
}

/** Бой идёт сейчас или стоит на паузе. */
export function isLiveFight(fight: FightDto): boolean {
  return isJudgeableFight(fight) && isLiveStatus(fight.status);
}

/** Живой ковёр — 0, с судимым боем — 1, остальные — 2. */
export function matActivityRank(fights: FightDto[] | undefined): number {
  if (!fights || fights.length === 0) return 2;
  if (fights.some(isLiveFight)) return 0;
  if (fights.some(isJudgeableFight)) return 1;
  return 2;
}

/** Бои, распределённые по своим коврам; чужие ковры отброшены. */
export function groupFightsByMat(
  mats: MatDto[] | null | undefined,
  fights: FightDto[] | null | undefined,
): Map<string, FightDto[]> {
  const matIds = new Set((mats ?? []).map((mat) => mat.id));
  const fightsByMat = new Map<string, FightDto[]>();
  for (const fight of fights ?? []) {
    const matId = fight.mat?.id;
    if (!matId || !matIds.has(matId)) continue;
    const list = fightsByMat.get(matId);
    if (list) list.push(fight);
    else fightsByMat.set(matId, [fight]);
  }
  return fightsByMat;
}

/**
 * Порядок ковров: ранг активности, затем номер. Ранг считается по боям ковра,
 * поэтому «первым» всегда оказывается ковёр, который судья ведёт прямо сейчас.
 *
 * Берёт только `{ id, number }`: и MatDto, и MatView с экрана ковров подходят
 * под этот тип, поэтому один и тот же компаратор сортирует и очередь судьи,
 * и карточки ковров.
 */
export function compareMatsByActivity(
  fightsByMat: Map<string, FightDto[]>,
): (a: { id: string; number: number }, b: { id: string; number: number }) => number {
  return (a, b) => {
    const rank =
      matActivityRank(fightsByMat.get(a.id)) -
      matActivityRank(fightsByMat.get(b.id));
    return rank || a.number - b.number;
  };
}

/**
 * Бой, который судья открывает первым. Порядок совпадает с порядком карточек
 * на экране ковров: ковры с живым боем, затем с судимым, внутри ранга — по
 * номеру ковра, бои ковра — по времени.
 *
 * `null` — судимых боёв нет: вызывающий показывает список ковров.
 */
export function selectNextFightId(
  mats: MatDto[] | null | undefined,
  fights: FightDto[] | null | undefined,
): string | null {
  const fightsByMat = groupFightsByMat(mats, fights);
  const orderedMats = [...(mats ?? [])].sort(
    compareMatsByActivity(fightsByMat),
  );

  for (const mat of orderedMats) {
    const fight = selectCurrentFightOnMat(fightsByMat.get(mat.id));
    if (fight) return fight.id;
  }
  return null;
}

/**
 * Текущий бой ковра — то, что открывает кнопка «Судить» на его карточке и что
 * выбирает тап по событию, когда доходит до этого ковра: живой бой важнее
 * расписания (ковёр мог уйти вперёд от плана), без живого — первый судимый
 * по времени → раунду → позиции, без автопроходов и боёв без пары.
 *
 * `null` — судимых боёв на ковре нет.
 */
export function selectCurrentFightOnMat(
  fights: FightDto[] | null | undefined,
): FightDto | null {
  const list = [...(fights ?? [])].sort(compareFightsBySchedule);
  return list.find(isLiveFight) ?? list.find(isJudgeableFight) ?? null;
}

/**
 * Следующий бой текущего ковра — кнопка «Следующий» на пульте. Кандидаты уже
 * скоуплены запросом к одному ковру; текущий (завершённый) бой исключается.
 * Порядок тот же, что в общей очереди судьи: время → раунд → позиция, без
 * автопроходов и боёв без определённой пары.
 *
 * `null` — на ковре не осталось судимых боёв.
 */
export function selectNextFightOnMat(
  fights: FightDto[] | null | undefined,
  currentFightId: string | null | undefined,
): FightDto | null {
  const upcoming = (fights ?? [])
    .filter((f) => f.id !== currentFightId && isJudgeableFight(f))
    .sort(compareFightsBySchedule);
  return upcoming[0] ?? null;
}
