import { compareFightsBySchedule, type FightDto } from "@/entities/bracket";
import type { FightsGroupBy } from "./display-prefs";

export type FightGroupNode = {
  key: string;
  title: string;
  /** Уточнение группы (дисциплина и возраст категории) — вторая, тихая строка. */
  subtitle?: string;
  fights: FightDto[];
  children?: FightGroupNode[];
};

/** Метка пола для категории. */
function genderLabel(gender?: string): string {
  return gender === "FEMALE" ? "Женщины" : "Мужчины";
}

/**
 * Человекочитаемый возраст: имя группы и диапазон лет — но диапазон только если
 * его нет в самом имени. Бэкенд отдаёт имя вроде «Adults (18+)», и дописанный
 * следом «(18–40)» превращал подпись в «Adults (18+) (18–40)».
 */
function ageLabel(
  wc?: NonNullable<FightDto["bracket"]>["weightCategory"],
): string {
  const age = wc?.ageGroup;
  if (!age?.name) return "";
  const hasRange =
    age.minAge != null && age.maxAge != null && !/\d/.test(age.name);
  return hasRange ? `${age.name} (${age.minAge}–${age.maxAge})` : age.name;
}

/**
 * Вес и пол — то, чем категории отличаются друг от друга на одном экране. Идёт
 * первым: подпись категории на телефоне обрезается, и хвост строки теряется.
 * `label` — само значение веса («65-70»), единицу измерения дописывает UI.
 */
export function categoryHeadline(fight: FightDto): string {
  const wc = fight.bracket?.weightCategory;
  if (!wc) return "—";
  const weight = wc.label ? `${wc.label} кг` : "";
  return [weight, genderLabel(wc.gender)].filter(Boolean).join(" · ") || "—";
}

/**
 * Дисциплина и возраст категории — уточнение, одинаковое у большинства групп
 * этапа. На мобильных уходит во вторую, тихую строку заголовка группы.
 */
export function categorySubline(fight: FightDto): string {
  const wc = fight.bracket?.weightCategory;
  if (!wc) return "";
  const discipline = wc.discipline?.displayName || wc.discipline?.name || "";
  return [discipline, ageLabel(wc)].filter(Boolean).join(" · ");
}

/** Подпись категории одной строкой: колонка таблицы и ключ группировки. */
export function categoryLabel(fight: FightDto): string {
  return [categoryHeadline(fight), categorySubline(fight)]
    .filter(Boolean)
    .join(" · ");
}

export function matKey(fight: FightDto): string {
  const mat = fight.mat;
  if (!mat) return "no-mat";
  return `mat-${mat.id ?? mat.number ?? mat.name}`;
}

export function matTitle(fight: FightDto): string {
  const mat = fight.mat;
  if (!mat) return "Ковёр не назначен";
  return mat.number != null ? `${mat.name} · № ${mat.number}` : mat.name;
}

export function matShortLabel(fight: FightDto): string {
  const mat = fight.mat;
  if (!mat) return "—";
  return mat.number != null ? `${mat.name} №${mat.number}` : mat.name;
}

/**
 * Бой готов к показу в операционной таблице: есть оба участника.
 * Сортировка внутри группы — общий примитив очереди судьи: время, затем
 * раунд и позиция, чтобы таблица боёв и карточка ковра шли одним порядком.
 */
export function isReadyFight(fight: FightDto): boolean {
  return Boolean(fight.participant1 && fight.participant2);
}

function sortFights(a: FightDto, b: FightDto): number {
  return compareFightsBySchedule(a, b);
}

function sortMatGroups(a: FightGroupNode, b: FightGroupNode): number {
  const numA = a.fights[0]?.mat?.number ?? 999;
  const numB = b.fights[0]?.mat?.number ?? 999;
  return numA - numB;
}

function groupByKey(
  fights: FightDto[],
  getKey: (f: FightDto) => string,
  getTitle: (f: FightDto) => string,
  getSubtitle?: (f: FightDto) => string,
): FightGroupNode[] {
  const groups = new Map<string, FightGroupNode>();
  for (const fight of fights) {
    const key = getKey(fight);
    const group = groups.get(key) ?? {
      key,
      title: getTitle(fight),
      subtitle: getSubtitle?.(fight) || undefined,
      fights: [],
    };
    group.fights.push(fight);
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    group.fights.sort(sortFights);
  }
  return [...groups.values()];
}

function nestSecondary(
  primary: FightGroupNode[],
  secondary: "mat" | "category",
): FightGroupNode[] {
  return primary.map((group) => {
    const children =
      secondary === "mat"
        ? groupByKey(group.fights, matKey, matTitle).sort(sortMatGroups)
        : groupByKey(
            group.fights,
            categoryLabel,
            categoryHeadline,
            categorySubline,
          );
    return { ...group, children };
  });
}

/** Build primary → secondary tree according to display prefs. */
export function buildFightGroups(
  fights: FightDto[],
  groupBy: FightsGroupBy,
): FightGroupNode[] {
  if (groupBy === "none") return [];

  if (groupBy === "category") {
    // Заголовок группы — короткая часть подписи (вес и пол), дисциплина и возраст
    // уходят во вторую строку: целиком подпись обрезалась на телефоне.
    const primary = groupByKey(
      fights,
      categoryLabel,
      categoryHeadline,
      categorySubline,
    );
    return nestSecondary(primary, "mat");
  }

  const primary = groupByKey(fights, matKey, matTitle).sort(sortMatGroups);
  return nestSecondary(primary, "category");
}
