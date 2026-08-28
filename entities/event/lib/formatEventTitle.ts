export function formatEventTitle(title?: string | null): string {
  const trimmed = title?.trim() ?? "";
  if (!trimmed) return "Без названия";
  const first = trimmed[0];
  if (first === first.toUpperCase()) return trimmed;
  return first.toUpperCase() + trimmed.slice(1);
}
