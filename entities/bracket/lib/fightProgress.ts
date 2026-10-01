/**
 * Единая логика «значимого» боя и прогресса турнира: один источник истины
 * в entities/bracket для всех экранов (EventStatsBoard, BracketsBoard,
 * FightsBoard, MatsBoard) — цифры «всего боёв» везде считаются одинаково.
 *
 * Типы структурные: работают и с BracketFight (сетки), и с FightDto (бои).
 */

type FightLike = {
  isBye?: boolean;
  status?: string;
};

/** Автопроход (bye) — билет вместо боя, в прогресс не идёт. */
export function isByeFight(fight: FightLike): boolean {
  return Boolean(fight.isBye);
}

/** Бой имеет смысл и учитывается в прогрессе соревнования. */
export function isActionableFight(fight: FightLike): boolean {
  return !isByeFight(fight);
}

/**
 * Статусы боя как примитивы, а не как разбросанные по экранам сравнения.
 * Фильтры досок и подсчёт прогресса берут эти предикаты, иначе «Идут» на
 * одном экране и «живой» в очереди судьи рано или поздно разойдутся.
 */
export function isLiveStatus(status: string | undefined): boolean {
  return status === "IN_PROGRESS" || status === "PAUSED";
}

/** Бой дошёл до результата: COMPLETED или отменённый. */
export function isFinishedStatus(status: string | undefined): boolean {
  return status === "COMPLETED" || status === "CANCELLED";
}

/**
 * Бой идёт именно сейчас — без паузы. Отдельное от `isLiveStatus`: фильтр
 * «Идут» и счётчик на группе не должны считать бой на паузе, который судья
 * остановил, тогда как ранг активности ковра — должен.
 */
export function isRunningStatus(status: string | undefined): boolean {
  return status === "IN_PROGRESS";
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
    if (isFinishedStatus(fight.status)) completed += 1;
    if (isLiveStatus(fight.status)) live += 1;
  }
  return { total, completed, live };
}

/** Прогресс одной турнирной сетки. */
export function bracketProgress(bracket: {
  fights: FightLike[];
}): FightProgress {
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
