/** Nest gender → UI MALE/FEMALE (legacy GraphQL enum). */
export function mapGender(value?: string | null): "MALE" | "FEMALE" {
  if (!value) return "MALE";
  const normalized = value.trim().toUpperCase();
  if (normalized === "FEMALE" || normalized === "F") return "FEMALE";
  return "MALE";
}

/** UI MALE/FEMALE → Nest `male` | `female`. */
export function toApiGender(
  value?: string | null,
): "male" | "female" {
  return mapGender(value) === "FEMALE" ? "female" : "male";
}
