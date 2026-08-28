"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/shared/ui/card";
import Image from "next/image";
import Link from "next/link";
import { EventCardProps } from "../model/types";
import { formatDate } from "@/shared/lib/date/formatDate";
import { DEFAULT_IMAGE, isValidImageUrl } from "@/shared/lib/media/imageUrl";
import { normalizeMediaUrl } from "@/shared/config/api";

function resolveCoverSrc(url?: string | null): string {
  const normalized = normalizeMediaUrl(url);
  return normalized && isValidImageUrl(normalized) ? normalized : DEFAULT_IMAGE;
}

export const EventCard = ({ event, priority, actions }: EventCardProps) => {
  const coverSrc = resolveCoverSrc(event.imageUrl);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgSrc = failedSrc === coverSrc ? DEFAULT_IMAGE : coverSrc;

  return (
    <div className="relative w-full sm:max-w-80 group">
      {actions}
      <Card className="w-full h-100 border border-[var(--card-border)] dark:border-border bg-gradient-to-b from-[var(--card-background)] to-[var(--gradient-card-background)] transition-shadow duration-200 shadow-[0px_2px_6px_rgba(0,0,0,0.08)] dark:shadow-[0px_2px_6px_rgba(255,255,255,0.06)] hover:shadow-[0px_4px_10px_rgba(0,0,0,0.15),_0px_8px_20px_rgba(0,0,0,0.1)] dark:hover:shadow-[0px_4px_10px_rgba(255,255,255,0.08),_0px_8px_20px_rgba(255,255,255,0.05)]">
      <CardHeader>
        <div>
          <Link href={event.link}>
            <div
              className="relative w-full overflow-hidden rounded-t-lg bg-gray-100 dark:bg-gray-800"
              style={{ height: "192px" }}
            >
              <Image
                src={imgSrc}
                alt={event.title}
                fill
                className="object-cover transition-opacity duration-200"
                onError={() => setFailedSrc(coverSrc)}
                priority={priority}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                loading={priority ? "eager" : "lazy"}
              />
            </div>
          </Link>
        </div>
        <Link className="mt-6 w-fit" href={event.link}>
          <CardTitle>{event.title}</CardTitle>
        </Link>
      </CardHeader>
      <CardContent className="h-full">
        <p>{formatDate(event.date)}</p>
        <p className="text-sm text-gray-500 mt-1">{event.location}</p>
      </CardContent>
    </Card>
    </div>
  );
};
