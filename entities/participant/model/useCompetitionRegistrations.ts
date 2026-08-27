"use client";

import { useQuery } from "@tanstack/react-query";
import { getCompetitionRegistrationsByEvent } from "../api/competitionRegistrations";
import { mapQuery, queryKeys } from "@/shared/lib/query";

export function useCompetitionRegistrations(eventId: string | undefined) {
  const enabled = Boolean(eventId);
  const query = useQuery({
    queryKey: queryKeys.competitionRegistrations.byEvent(eventId ?? ""),
    queryFn: () => getCompetitionRegistrationsByEvent(eventId!),
    enabled,
  });

  return mapQuery(query, enabled);
}
