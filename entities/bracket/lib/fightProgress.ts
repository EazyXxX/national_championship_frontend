/**
 * Единая логика «значимого» боя и прогресса турнира.
 *
 * Раньше один и тот же фильтр «бой имеет смысл» был скопирован в четырёх
 * местах (EventStatsBoard, BracketsBoard, FightsBoard, MatsBoard) с разным
 * поведением — из-за этого цифры «всего боёв» разъезжались по экранам.
 * Теперь это один источник истины в entities/bracket.
 *
 * Типы структурные: работают и с BracketFight (сетки), и с FightDto (бои).
 */

type FightLike = {
  isBye?: boolean;
  participant1?: { id?: string } | null;
  participant2?: { id?: string } | null;
  status?: string;
};

/** Автопроход без данных: билет вместо боя, в прогресс не идёт. */
export function isByeFight(fight: FightLike): boolean {
  return Boolean(fight.isBye && (!fight.participant1 || !fight.participant2));
}

/** Бой имеет смысл и учитывается в прогрессе соревнования. */
export function isActionableFight(fight: FightLike): boolean {
  return !isByeFight(fight);
}

export type FightProgress = {
  total: number;
  completed: number;
  live: number;
};

/** Прогресс по списку боёв (без авто-проходов). */
export function fightsProgress(fights: FightLike[]): FightProgress {
  let total = 0;
  let completed = 0;
  let live = 0;
  for (const fight of fights) {
    if (!isActionableFight(fight)) continue;
    total += 1;
    if (fight.status === "COMPLETED") completed += 1;
    if (fight.status === "IN_PROGRESS" || fight.status === "PAUSED") live += 1;
  }
  return { total, completed, live };
}

/** Прогресс одной турнирной сетки. */
export function bracketProgress(bracket: { fights: FightLike[] }): FightProgress {
  return fightsProgress(bracket.fights);
}

export type CompetitionStats = FightProgress & {
  /** Категории, где все бои завершены. */
  finishedBrackets: number;
  percent: number;
};

/** Общая сводка по всем сеткам соревнования. */
export function competitionStatsFromBrackets(
  brackets: { fights: FightLike[] }[],
): CompetitionStats {
  let total = 0;
  let completed = 0;
  let live = 0;
  let finishedBrackets = 0;
  for (const bracket of brackets) {
    const progress = bracketProgress(bracket);
    total += progress.total;
    completed += progress.completed;
    live += progress.live;
    if (progress.total > 0 && progress.completed === progress.total) {
      finishedBrackets += 1;
    }
  }
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, live, finishedBrackets, percent };
}
