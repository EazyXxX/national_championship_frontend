"use client";

import { useCallback, useState } from "react";
import { Calendar, MapPin } from "lucide-react";
import { Card, CardTitle } from "@/shared/ui/card";
import Link from "next/link";
import { EventCardProps } from "../model/types";
import { prefetchEventData } from "../model/prefetchEvent";
import { formatDate } from "@/shared/lib/date/formatDate";
import { eventCoverSrc } from "../lib/orderEventGallery";
import {
  EVENT_CARD_BODY_CLASS,
  EVENT_CARD_META_CLASS,
  EVENT_CARD_SHELL_CLASS,
  EVENT_CARD_SIZE_CLASS,
  EVENT_CARD_TITLE_CLASS,
} from "./eventCardStyles";
import { EventCardCover } from "./EventCardCover";
import { DEFAULT_IMAGE } from "@/shared/lib/media/imageUrl";

export const EventCard = ({ event, priority, actions }: EventCardProps) => {
  const coverSrc = eventCoverSrc(event.imageUrl, event.imageUrls);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgSrc = failedSrc === coverSrc ? DEFAULT_IMAGE : coverSrc;

  // Прогреваем деталь события и число участников в кэш ещё до клика, чтобы
  // страница `/events/:id` смонтировалась сразу с данными, без мигания скелетона.
  const prefetchDetail = useCallback(() => {
    prefetchEventData(event.id);
  }, [event.id]);

  return (
    <div className={`group relative ${EVENT_CARD_SIZE_CLASS}`}>
      {actions}
      <Card className={EVENT_CARD_SHELL_CLASS}>
        <Link
          href={event.link}
          onMouseEnter={prefetchDetail}
          onFocus={prefetchDetail}
          onTouchStart={prefetchDetail}
          className="flex min-h-0 flex-1 flex-col p-2.5"
        >
          <EventCardCover
            src={imgSrc}
            alt=""
            priority={priority}
            onError={() => setFailedSrc(coverSrc)}
          />
          <div className={EVENT_CARD_BODY_CLASS}>
            <CardTitle
              className={`${EVENT_CARD_TITLE_CLASS} group-hover:underline group-hover:underline-offset-2`}
            >
              {event.title}
            </CardTitle>
            <div className={EVENT_CARD_META_CLASS}>
              <p className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <time dateTime={event.date}>
                  {formatDate(event.date, { weekday: "short" })}
                </time>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="line-clamp-2 leading-snug">
                  {event.location}
                </span>
              </p>
            </div>
          </div>
        </Link>
      </Card>
    </div>
  );
};
