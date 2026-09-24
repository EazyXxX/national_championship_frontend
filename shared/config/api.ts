export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || ""
).replace(/\/$/, "");

export const withApiBase = (path: string) => {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
};

const LOCALHOST_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i;
const UPLOADS_PATTERN = /^\/?uploads\//i;

export const normalizeMediaUrl = (url?: string | null): string | null => {
  if (!url) {
    return null;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (API_BASE_URL && LOCALHOST_PATTERN.test(trimmed)) {
      return trimmed.replace(LOCALHOST_PATTERN, API_BASE_URL);
    }
    return trimmed;
  }

  if (UPLOADS_PATTERN.test(trimmed)) {
    return withApiBase(trimmed);
  }

  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
};

/** Same-origin `/uploads/...` so `<img>` is not blocked by the API's CORP. */
export const toBrowserMediaUrl = (url?: string | null): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) {
    return trimmed;
  }

  const normalized = normalizeMediaUrl(trimmed);
  if (!normalized) return null;

  try {
    const parsed = new URL(normalized);
    if (parsed.pathname.startsWith("/uploads/")) {
      return parsed.pathname;
    }
  } catch {
    if (UPLOADS_PATTERN.test(normalized)) {
      return normalized.startsWith("/") ? normalized : `/${normalized}`;
    }
  }

  return normalized;
};
