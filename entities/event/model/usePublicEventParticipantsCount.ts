"use client";

import { useQuery } from "@tanstack/react-query";
import { getPublicEventParticipantsCount } from "../api/registrations";
import { mapQuery, queryKeys } from "@/shared/lib/query";

/**
 * Публичное число участников события. Включён только для не-менеджеров
 * (менеджеры вместо этого получают полный список участников).
 * Ключ совпадает с префетчем — при наведении на карточку события данные
 * уже в кэше, поэтому счётчик не «мигает» после перехода.
 */
export function usePublicEventParticipantsCount(
  eventId: string | undefined,
  enabled = true,
) {
  const isEnabled = Boolean(eventId) && enabled;
  const query = useQuery({
    queryKey: queryKeys.eventParticipants.count(eventId ?? ""),
    queryFn: () => getPublicEventParticipantsCount(eventId!),
    enabled: isEnabled,
  });
  return mapQuery(query, isEnabled);
}
