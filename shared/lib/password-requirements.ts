import commonPasswordsJson from "@/shared/config/common-passwords.json";

const COMMON_PASSWORDS: ReadonlySet<string> = new Set(
  commonPasswordsJson.map((value) => value.toLowerCase()),
);

/**
 * Слова, на которых часто строят пароль: словарные основы без цифровой
 * обвязки («ILoveYou2024» = iloveyou + год) плюс слова-сезоны. Используется
 * индикатором надёжности: такая основа = zero дополнительной энтропии.
 */
export const COMMON_WORD_HINTS: ReadonlySet<string> = new Set(
  commonPasswordsJson
    .map((value) => value.toLowerCase())
    .filter((value) => /^[a-zа-яё]{4,}$/u.test(value)),
);

/** Слова-сезоны: отдельная подсказка эвристике надёжности. */
export const SEASON_WORD_HINTS: ReadonlySet<string> = new Set([
  "зима",
  "весна",
  "лето",
  "осень",
  "winter",
  "spring",
  "summer",
  "autumn",
  "fall",
]);

/** Нижний регистр + срез хвостовой пунктуации («qwerty123.» — всё ещё словарный). */
export function normalizeForCommonCheck(password: string): string {
  return password
    .trim()
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+$/u, "");
}

/**
 * `true`, если пароль в словаре распространённых. Единая проверка для
 * валидации формы и чек-листа требований — чтобы они не расходились.
 */
export function isCommonPassword(password: string): boolean {
  return COMMON_PASSWORDS.has(normalizeForCommonCheck(password));
}
