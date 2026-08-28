import { withCoverFirst, type EventImageDto } from "@/entities/event";
import { toBrowserMediaUrl } from "@/shared/config/api";
import { DEFAULT_IMAGE } from "@/shared/lib/media/imageUrl";

export type EventEditSource = {
  title: string;
  description?: string | null;
  date: string;
  location: string;
  imageUrl?: string | null;
  imageUrls?: string[];
  images?: EventImageDto[];
};

export function toEventEditInitialData(event: EventEditSource) {
  const imageUrls = withCoverFirst(
    (event.imageUrls ?? [])
      .map((url) => toBrowserMediaUrl(url))
      .filter((url): url is string => Boolean(url)),
    event.imageUrl,
    (url) => url,
  );
  const images = event.images
    ? withCoverFirst(
        event.images.map((image) => ({
          ...image,
          imageUrl: toBrowserMediaUrl(image.imageUrl) || image.imageUrl,
        })),
        event.imageUrl,
        (image) => image.imageUrl,
      )
    : undefined;

  return {
    title: event.title,
    description: event.description || "",
    date: new Date(event.date).toISOString().slice(0, 16),
    location: event.location,
    imageUrl:
      toBrowserMediaUrl(event.imageUrl) || imageUrls[0] || DEFAULT_IMAGE,
    imageUrls,
    images,
  };
}
