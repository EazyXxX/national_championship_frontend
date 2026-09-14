"use client";

import { useQuery } from "@tanstack/react-query";
import { getEventRegistrationsByEvent } from "../api/registrations";
import { mapQuery, queryKeys } from "@/shared/lib/query";

export function useEventRegistrations(
  eventId: string | undefined,
  options?: { refetchInterval?: number | false },
) {
  const enabled = Boolean(eventId);
  const query = useQuery({
    queryKey: queryKeys.eventRegistrations.byEvent(eventId ?? ""),
    queryFn: () => getEventRegistrationsByEvent(eventId!),
    enabled,
    refetchInterval: options?.refetchInterval,
  });

  return mapQuery(query, enabled);
}
