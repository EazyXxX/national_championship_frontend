import { toBrowserMediaUrl } from "@/shared/config/api";
import { DEFAULT_IMAGE, isValidImageUrl } from "@/shared/lib/media/imageUrl";

export function mediaKey(url: string): string {
  return toBrowserMediaUrl(url) || url.trim();
}

export function sameMedia(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  return mediaKey(a) === mediaKey(b);
}

export function withCoverFirst<T>(
  items: T[],
  cover: string | null | undefined,
  getUrl: (item: T) => string,
): T[] {
  if (!cover || items.length === 0) return items;
  const coverIndex = items.findIndex((item) => sameMedia(getUrl(item), cover));
  if (coverIndex <= 0) return items;
  const next = [...items];
  const [coverItem] = next.splice(coverIndex, 1);
  next.unshift(coverItem);
  return next;
}

function isDisplayableSrc(url: string): boolean {
  return (
    url.startsWith("blob:") ||
    url.startsWith("data:") ||
    url === DEFAULT_IMAGE ||
    isValidImageUrl(url)
  );
}

export function eventImageSrcs(
  imageUrl?: string | null,
  imageUrls?: string[],
): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();

  for (const raw of [imageUrl, ...(imageUrls ?? [])]) {
    const url = toBrowserMediaUrl(raw);
    if (!url || !isDisplayableSrc(url)) continue;
    const key = mediaKey(url);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(url);
  }

  const ordered = withCoverFirst(unique, imageUrl, (url) => url);
  return ordered.length > 0 ? ordered : [DEFAULT_IMAGE];
}

export function eventCoverSrc(
  imageUrl?: string | null,
  imageUrls?: string[],
): string {
  return eventImageSrcs(imageUrl, imageUrls)[0];
}

