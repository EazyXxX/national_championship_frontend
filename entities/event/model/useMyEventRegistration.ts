"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyEventRegistration } from "../api/registrations";
import { mapQuery, queryKeys } from "@/shared/lib/query";

/**
 * Текущая регистрация пользователя на событие (или null, если не записан).
 * Включается только для авторизованных пользователей.
 */
export function useMyEventRegistration(
  eventId: string | undefined,
  enabled = true,
) {
  const isEnabled = Boolean(eventId) && enabled;
  const query = useQuery({
    queryKey: queryKeys.myEventRegistration.byEvent(eventId ?? ""),
    queryFn: () => getMyEventRegistration(eventId!),
    enabled: isEnabled,
  });
  return mapQuery(query, isEnabled);
}
