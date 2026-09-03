"use client";

import { useQuery } from "@tanstack/react-query";
import { getEvents } from "../api/events";
import { queryError, queryKeys } from "@/shared/lib/query";

export function useEvents(options?: { archived?: boolean; enabled?: boolean }) {
  const archived = options?.archived === true;
  const query = useQuery({
    queryKey: queryKeys.events.list(archived),
    queryFn: () => getEvents(archived ? { archived: true } : undefined),
    enabled: options?.enabled !== false,
  });

  return {
    data: query.data ?? null,
    loading: query.isLoading,
    error: queryError(query.error),
    refetch: async () => {
      const result = await query.refetch();
      return result.data ?? null;
    },
  };
}
