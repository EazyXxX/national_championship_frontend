export type FightsGroupBy = "category" | "mat" | "none";

export type FightsColumnId =
  | "round"
  | "score"
  | "outcome"
  | "reason"
  | "judge"
  | "status"
  | "mat"
  | "category";

export type FightsColumnVisibility = Record<FightsColumnId, boolean>;

export type FightsDisplayPrefs = {
  groupBy: FightsGroupBy;
  columns: FightsColumnVisibility;
};

export const FIGHTS_DISPLAY_STORAGE_KEY = "fights_board_display_v4";

/** Always available in the columns constructor. */
export const BASE_COLUMNS: { id: FightsColumnId; label: string }[] = [
  { id: "round", label: "Раунд" },
  { id: "score", label: "Счёт" },
  { id: "outcome", label: "Результат" },
  { id: "reason", label: "Основание" },
  { id: "judge", label: "Судья" },
  { id: "status", label: "Статус" },
];

/** Shown only when grouping is off (flat list). */
export const FLAT_ONLY_COLUMNS: { id: FightsColumnId; label: string }[] = [
  { id: "mat", label: "Ковёр" },
  { id: "category", label: "Категория" },
];

export const GROUP_BY_OPTIONS: {
  value: FightsGroupBy;
  label: string;
  /** Короткая подпись для сегмент-контрола в узкой полосе фильтров. */
  shortLabel: string;
}[] = [
  { value: "category", label: "По категории", shortLabel: "Категории" },
  { value: "mat", label: "По ковру", shortLabel: "Ковры" },
  { value: "none", label: "Без группировки", shortLabel: "Список" },
];

/**
 * Колонки, которые имеют смысл в карточном (мобильном) виде, когда группировка
 * включена: ковёр и категория и так есть в заголовках групп.
 */
export const MOBILE_CARD_COLUMNS: { id: FightsColumnId; label: string }[] = [
  { id: "round", label: "Раунд" },
  { id: "status", label: "Статус" },
  { id: "score", label: "Счёт" },
  { id: "outcome", label: "Результат" },
];

/** Набор переключателей колонок для шторки «Отображение» на телефоне. */
export function mobileColumnOptions(
  groupBy: FightsGroupBy,
): { id: FightsColumnId; label: string }[] {
  return groupBy === "none"
    ? [...FLAT_ONLY_COLUMNS, ...MOBILE_CARD_COLUMNS]
    : MOBILE_CARD_COLUMNS;
}

export const DEFAULT_FIGHTS_DISPLAY_PREFS: FightsDisplayPrefs = {
  groupBy: "category",
  columns: {
    round: true,
    score: true,
    outcome: true,
    reason: true,
    judge: true,
    status: true,
    mat: true,
    category: true,
  },
};

function isGroupBy(value: unknown): value is FightsGroupBy {
  return value === "category" || value === "mat" || value === "none";
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

/** Parse stored JSON; fall back to defaults for missing/invalid fields. */
export function parseFightsDisplayPrefs(
  raw: string | null,
): FightsDisplayPrefs {
  if (!raw) {
    return {
      groupBy: DEFAULT_FIGHTS_DISPLAY_PREFS.groupBy,
      columns: { ...DEFAULT_FIGHTS_DISPLAY_PREFS.columns },
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<FightsDisplayPrefs>;
    const columns = { ...DEFAULT_FIGHTS_DISPLAY_PREFS.columns };
    if (parsed.columns && typeof parsed.columns === "object") {
      for (const id of Object.keys(columns) as FightsColumnId[]) {
        if (isBoolean(parsed.columns[id])) {
          columns[id] = parsed.columns[id];
        }
      }
    }
    return {
      groupBy: isGroupBy(parsed.groupBy)
        ? parsed.groupBy
        : DEFAULT_FIGHTS_DISPLAY_PREFS.groupBy,
      columns,
    };
  } catch {
    return {
      groupBy: DEFAULT_FIGHTS_DISPLAY_PREFS.groupBy,
      columns: { ...DEFAULT_FIGHTS_DISPLAY_PREFS.columns },
    };
  }
}

/**
 * Effective column visibility for the table.
 * Mat/category come from prefs only in flat list; when grouped they live in headers.
 */
export function resolveVisibleColumns(
  prefs: FightsDisplayPrefs,
): FightsColumnVisibility {
  const flat = prefs.groupBy === "none";
  return {
    round: prefs.columns.round,
    score: prefs.columns.score,
    outcome: prefs.columns.outcome,
    reason: prefs.columns.reason,
    judge: prefs.columns.judge,
    status: prefs.columns.status,
    mat: flat && prefs.columns.mat,
    category: flat && prefs.columns.category,
  };
}

/** Column count for group header colSpan: visible optional cols + fight + actions. */
export function fightsTableColSpan(columns: FightsColumnVisibility): number {
  let count = 2; // fight + actions
  for (const visible of Object.values(columns)) {
    if (visible) count += 1;
  }
  return count;
}
