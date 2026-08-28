export function formatEventTitle(title?: string | null): string {
  const trimmed = title?.trim() ?? "";
  if (!trimmed) return "Без названия";
  return trimmed[0].toUpperCase() + trimmed.slice(1).toLowerCase();
}
