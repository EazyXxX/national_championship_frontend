import { toBrowserMediaUrl } from "@/shared/config/api";

const DEFAULT_IMAGE = "/pankr_mock.png";

const hasValidImageExtension = (path: string): boolean => {
  return /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(path);
};

export const isValidImageUrl = (url: string): boolean => {
  if (url.startsWith("/")) {
    return hasValidImageExtension(url);
  }
  try {
    const parsedUrl = new URL(url);
    return (
      parsedUrl.protocol.startsWith("http") &&
      hasValidImageExtension(parsedUrl.pathname)
    );
  } catch {
    return false;
  }
};

export const withFallbackImage = (url?: string | null): string => {
  if (url && isValidImageUrl(url)) return url;
  return DEFAULT_IMAGE;
};

export const resolveMediaSrc = (url?: string | null): string => {
  const browser = toBrowserMediaUrl(url);
  if (!browser) return DEFAULT_IMAGE;
  if (
    browser.startsWith("blob:") ||
    browser.startsWith("data:") ||
    browser === DEFAULT_IMAGE ||
    isValidImageUrl(browser)
  ) {
    return browser;
  }
  return DEFAULT_IMAGE;
};

export { DEFAULT_IMAGE };
