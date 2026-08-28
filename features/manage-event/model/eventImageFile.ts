export const EVENT_IMAGE_MAX_COUNT = 5;
export const EVENT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export type EventImageFile = {
  id?: string;
  file?: File;
  url: string;
  name: string;
  size: number;
  hasError?: boolean;
  errorMessage?: string;
};

export function validateEventImages(
  currentCount: number,
  files: File[],
): string | null {
  if (currentCount + files.length > EVENT_IMAGE_MAX_COUNT) {
    return `Максимальное количество изображений: ${EVENT_IMAGE_MAX_COUNT}`;
  }
  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      return `Файл «${file.name}» не является изображением`;
    }
    if (file.size > EVENT_IMAGE_MAX_BYTES) {
      return `Файл «${file.name}» превышает 5MB`;
    }
  }
  return null;
}
