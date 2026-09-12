/**
 * Русские плюральные формы: pluralRu(5, "бой", "боя", "боёв") → «5 боёв».
 * 0 считается как «много»: «0 боёв», «0 участников».
 */
export function pluralRu(
  n: number,
  one: string,
  few: string,
  many: string,
): string {
  const abs = Math.abs(Math.round(n)) % 100;
  const last = abs % 10;
  if (abs >= 11 && abs <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}
