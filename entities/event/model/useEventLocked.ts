"use client";

import { eventStageLock } from "../lib/eventStageLock";
import { useEvent } from "./useEvent";

/**
 * Одна подписка на событие для админских досок: гейт загрузки плюс
 * рассчитанные блокировки (`entities/event/lib/eventStageLock`).
 *
 * Данные идут с поллингом 30 с: организатор завершает соревнование со своего
 * устройства, остальные (телефоны судей) подхватывают блокировку в течение
 * ≤30 с. Гарантию даёт бэкенд — он сам отклоняет правки после завершения.
 */
export function useEventLocked(eventId: string | undefined) {
  const { data: event, loading } = useEvent(eventId, {
    refetchInterval: Boolean(eventId) ? 30_000 : false,
  });

  return { loading, lock: eventStageLock(event) };
}
