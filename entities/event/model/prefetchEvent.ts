import { getEvent } from "../api/events";
import { getPublicEventParticipantsCount } from "../api/registrations";
import { prefetchQuery, queryKeys } from "@/shared/lib/query";

/**
 * Прогревает деталь события в кэш до перехода на `/events/:id`.
 * Ключ совпадает с `queryKeys.events.detail`, который использует `useEvent`, —
 * поэтому после префетча страница события рендерится сразу с данными.
 */
export function prefetchEvent(eventId: string | undefined): void {
  if (!eventId) return;
  prefetchQuery(queryKeys.events.detail(eventId), () => getEvent(eventId));
}

/**
 * Прогревает всё публичное состояние страницы события разом:
 * деталь + публичное число участников. Вызывается при наведении/фокусе/тапе
 * по карточке события в каталоге.
 */
export function prefetchEventData(eventId: string | undefined): void {
  if (!eventId) return;
  prefetchEvent(eventId);
  prefetchQuery(queryKeys.eventParticipants.count(eventId), () =>
    getPublicEventParticipantsCount(eventId),
  );
}
