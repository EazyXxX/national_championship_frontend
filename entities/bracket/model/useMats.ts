"use client";

import { useQuery } from "@tanstack/react-query";
import { getMatsByEvent, getMyMatsByEvent } from "../api/mats";
import { mapQuery, queryKeys } from "@/shared/lib/query";

export function useMatsByEvent(
  eventId: string | undefined,
  options?: { refetchInterval?: number | false },
) {
  const enabled = Boolean(eventId);
  const query = useQuery({
    queryKey: queryKeys.mats.byEvent(eventId ?? ""),
    queryFn: () => getMatsByEvent(eventId!),
    enabled,
    refetchInterval: options?.refetchInterval,
  });

  return mapQuery(query, enabled);
}

export function useMyMatsByEvent(
  eventId: string | undefined,
  options?: { enabled?: boolean; refetchInterval?: number | false },
) {
  const enabled = Boolean(eventId) && (options?.enabled ?? true);
  const query = useQuery({
    queryKey: queryKeys.mats.mineByEvent(eventId ?? ""),
    queryFn: () => getMyMatsByEvent(eventId!),
    enabled,
    refetchInterval: options?.refetchInterval,
  });

  return mapQuery(query, enabled);
}
