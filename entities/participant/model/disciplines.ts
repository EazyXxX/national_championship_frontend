export const DISCIPLINES = {
  TRADITIONAL: {
    name: "traditional",
    displayName: "Традиционный панкратион",
  },
  CLASSICAL: {
    name: "classical",
    displayName: "Классический панкратион",
  },
} as const;

/** Короткая метка пола для подписей категорий: «М» / «Ж». */
export function genderShort(gender: string): string {
  return gender === "MALE" ? "М" : gender === "FEMALE" ? "Ж" : gender;
}
