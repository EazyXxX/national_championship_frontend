export function isSafeInternalPath(path: string): boolean {
  return (
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.includes("://") &&
    !path.includes("\\")
  );
}

export function accountHref(next?: string | null): string {
  if (!next || !isSafeInternalPath(next)) return "/account";
  return `/account?next=${encodeURIComponent(next)}`;
}

export function resolveNextPath(
  next: string | null | undefined,
): string | null {
  if (!next || !isSafeInternalPath(next)) return null;
  return next;
}
