"use client";

import { useQuery } from "@tanstack/react-query";
import { getEvent } from "../api/events";
import { queryError, queryKeys } from "@/shared/lib/query";

export function useEvent(eventId: string | undefined) {
  const enabled = Boolean(eventId);
  const query = useQuery({
    queryKey: queryKeys.events.detail(eventId ?? ""),
    queryFn: () => getEvent(eventId!),
    enabled,
  });

  return {
    data: query.data ?? null,
    loading: query.isLoading,
    error: queryError(query.error),
    refetch: async () => {
      if (!enabled) return null;
      const result = await query.refetch();
      return result.data ?? null;
    },
  };
}
