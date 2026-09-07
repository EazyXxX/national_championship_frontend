"use client";

import { useQuery } from "@tanstack/react-query";
import { getEventFights, getFight } from "../api/fights";
import { mapQuery, queryKeys } from "@/shared/lib/query";

export function useEventFights(
  eventId: string | undefined,
  params?: { matId?: string; bracketId?: string; status?: string },
  options?: { enabled?: boolean; refetchInterval?: number | false },
) {
  const enabled = Boolean(eventId) && (options?.enabled ?? true);
  const query = useQuery({
    queryKey: queryKeys.fights.byEvent(eventId ?? "", params),
    queryFn: () => getEventFights(eventId!, params),
    enabled,
    refetchInterval: options?.refetchInterval,
  });

  return mapQuery(query, enabled);
}

export function useFight(
  fightId: string | undefined,
  options?: { enabled?: boolean; refetchInterval?: number | false },
) {
  const enabled = Boolean(fightId) && (options?.enabled ?? true);
  const query = useQuery({
    queryKey: queryKeys.fights.detail(fightId ?? ""),
    queryFn: () => getFight(fightId!),
    enabled,
    refetchInterval: options?.refetchInterval,
  });

  return mapQuery(query, enabled);
}
