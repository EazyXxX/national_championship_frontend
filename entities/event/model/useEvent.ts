"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getEvent } from "../api/events";
import { queryError, queryKeys } from "@/shared/lib/query";
import type { EventDto } from "./types";

export function useEvent(
  eventId: string | undefined,
  options?: { refetchInterval?: number | false },
) {
  const queryClient = useQueryClient();
  const enabled = Boolean(eventId);

  const query = useQuery({
    queryKey: queryKeys.events.detail(eventId ?? ""),
    queryFn: () => getEvent(eventId!),
    enabled,
    refetchInterval: options?.refetchInterval,
    placeholderData: () => {
      if (!eventId) return undefined;
      return (
        queryClient
          .getQueryData<EventDto[]>(queryKeys.events.list())
          ?.find((item) => item.id === eventId) ??
        queryClient
          .getQueryData<EventDto[]>(queryKeys.events.list(true))
          ?.find((item) => item.id === eventId)
      );
    },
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
