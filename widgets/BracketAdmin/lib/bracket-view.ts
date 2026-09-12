import { bracketProgress, type BracketDto } from "@/entities/bracket";
import { genderShort } from "@/entities/participant";

/** Опция фильтра по категории: ключ дедупликации + короткая/полная метки. */
export type CategoryOption = {
  id: string;
  key: string;
  shortLabel: string;
  label: string;
};

/** Есть ли в соревновании несколько дисциплин (тогда её показываем в метке). */
export function hasMultipleDisciplines(list: BracketDto[]): boolean {
  const set = new Set(
    list.map((b) => b.weightCategory.discipline.displayName),
  );
  return set.size > 1;
}

/** Category label + unique filter key per bracket. */
export function buildCategoryOptions(
  list: BracketDto[],
  disciplines: boolean,
): CategoryOption[] {
  return list.map((b) => {
    const shortParts = [
      disciplines ? b.weightCategory.discipline.displayName : null,
      b.weightCategory.ageGroup.name,
      `${b.weightCategory.label} кг`,
      genderShort(b.weightCategory.gender),
    ].filter(Boolean);

    return {
      id: b.id,
      key: `${b.weightCategory.discipline.displayName}|${b.weightCategory.ageGroup.name}|${b.weightCategory.gender}|${b.weightCategory.label}`,
      shortLabel: shortParts.join(" · "),
      label: `${b.weightCategory.discipline.displayName} — ${b.weightCategory.ageGroup.name} — ${
        b.weightCategory.gender === "MALE" ? "Мужчины" : "Женщины"
      } — ${b.weightCategory.label} кг`,
    };
  });
}

/** Уникальные ковры, встречающиеся в боях сеток (для фильтра). */
export function collectMatOptions(
  list: BracketDto[],
): { id: string; name: string }[] {
  const map = new Map<string, string>();
  for (const bracket of list) {
    for (const fight of bracket.fights) {
      if (fight.mat?.id) map.set(fight.mat.id, fight.mat.name);
    }
  }
  return [...map.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));
}

/** Фильтр сеток по выбранной категории и ковру. */
export function filterBrackets(
  list: BracketDto[],
  categories: CategoryOption[],
  categoryFilter: string,
  matFilter: string,
): BracketDto[] {
  let next =
    categoryFilter === "all"
      ? list
      : list.filter(
          (b) =>
            categories.find((c) => c.id === b.id)?.key === categoryFilter,
        );

  // Поиск спортсмена не скрывает категории: он подсвечивает совпадения
  // внутри сетки (см. highlightQuery в BracketVisualization).
  if (matFilter !== "all") {
    next = next.filter((b) => b.fights.some((f) => f.mat?.id === matFilter));
  }

  return next;
}

/** Имя победителя финального боя (или последнего доступного раунда). */
export function finalWinnerName(bracket: BracketDto): string | null {
  const sorted = [...bracket.fights].sort((a, b) => b.round - a.round);
  const finalFight = sorted.find((f) => f.isFinal) ?? sorted[0];
  const w = finalFight?.winner;
  if (!w) return null;
  return [w.lastName, w.firstName].filter(Boolean).join(" ");
}

/** Мета-строка прогресса сетки (для печати и заголовков). */
export function bracketProgressMeta(bracket: BracketDto): string {
  const progress = bracketProgress(bracket);
  return [
    `${progress.completed}/${progress.total} завершено`,
    progress.live > 0 ? `идут: ${progress.live}` : null,
    `сетка ${bracket.bracketSize}`,
    bracket.startTime
      ? `начало: ${new Date(bracket.startTime).toLocaleString("ru-RU")}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
