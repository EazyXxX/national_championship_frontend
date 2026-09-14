"use client";

import { useQuery } from "@tanstack/react-query";
import { listEventParticipantSummaries } from "../api/registrations";
import { mapQuery, queryKeys } from "@/shared/lib/query";

/** Список участников события для менеджера/админа (создателя события). */
export function useEventParticipantSummaries(
  eventId: string | undefined,
  enabled = true,
) {
  const isEnabled = Boolean(eventId) && enabled;
  const query = useQuery({
    queryKey: queryKeys.eventParticipants.summaries(eventId ?? ""),
    queryFn: () => listEventParticipantSummaries(eventId!),
    enabled: isEnabled,
  });
  return mapQuery(query, isEnabled);
}
