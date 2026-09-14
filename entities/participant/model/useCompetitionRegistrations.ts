"use client";

import { useQuery } from "@tanstack/react-query";
import { getCompetitionRegistrationsByEvent } from "../api/competitionRegistrations";
import { mapQuery, queryKeys } from "@/shared/lib/query";

export function useCompetitionRegistrations(
  eventId: string | undefined,
  options?: { refetchInterval?: number | false },
) {
  const enabled = Boolean(eventId);
  const query = useQuery({
    queryKey: queryKeys.competitionRegistrations.byEvent(eventId ?? ""),
    queryFn: () => getCompetitionRegistrationsByEvent(eventId!),
    enabled,
    refetchInterval: options?.refetchInterval,
  });

  return mapQuery(query, enabled);
}
