import type { FightDto } from "@/entities/bracket";
import type { FightsGroupBy } from "./display-prefs";

export type FightGroupNode = {
  key: string;
  title: string;
  fights: FightDto[];
  children?: FightGroupNode[];
};

/** Метка пола для категории. */
function genderLabel(gender?: string): string {
  return gender === "FEMALE" ? "Женщины" : "Мужчины";
}

/** Человекочитаемый возраст: имя группы + диапазон, если есть. */
function ageLabel(
  wc?: NonNullable<FightDto["bracket"]>["weightCategory"],
): string {
  const age = wc?.ageGroup;
  if (!age?.name) return "";
  if (age.minAge != null && age.maxAge != null) {
    return `${age.name} (${age.minAge}–${age.maxAge})`;
  }
  return age.name;
}

export function categoryLabel(fight: FightDto): string {
  const wc = fight.bracket?.weightCategory;
  if (!wc) return "—";
  const discipline = wc.discipline?.displayName || wc.discipline?.name || "";
  return (
    [discipline, ageLabel(wc), genderLabel(wc.gender), wc.label]
      .filter(Boolean)
      .join(" · ") || "—"
  );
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

/** Бой готов к показу в операционной таблице: есть оба участника, не автопроход. */
export function isReadyFight(fight: FightDto): boolean {
  const isBye = fight.isBye && (!fight.participant1 || !fight.participant2);
  if (isBye) return false;
  return Boolean(fight.participant1 && fight.participant2);
}

function sortFights(a: FightDto, b: FightDto): number {
  if (a.round !== b.round) return a.round - b.round;
  return a.position - b.position;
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
): FightGroupNode[] {
  const groups = new Map<string, FightGroupNode>();
  for (const fight of fights) {
    const key = getKey(fight);
    const group = groups.get(key) ?? {
      key,
      title: getTitle(fight),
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
        : groupByKey(group.fights, categoryLabel, categoryLabel);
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
    const primary = groupByKey(fights, categoryLabel, categoryLabel);
    return nestSecondary(primary, "mat");
  }

  const primary = groupByKey(fights, matKey, matTitle).sort(sortMatGroups);
  return nestSecondary(primary, "category");
}
