"use client";

import { useQuery } from "@tanstack/react-query";
import { getBracketsByEvent } from "../api/brackets";
import { mapQuery, queryKeys } from "@/shared/lib/query";

/**
 * Турнирные сетки события (с боями внутри). Кэшируется и переиспользуется
 * всеми экранами: BracketsBoard, BracketOverview, статистика, награждение.
 */
export function useBracketsByEvent(
  eventId: string | undefined,
  options?: { enabled?: boolean; refetchInterval?: number | false },
) {
  const enabled = Boolean(eventId) && (options?.enabled ?? true);
  const query = useQuery({
    queryKey: queryKeys.brackets.byEvent(eventId ?? ""),
    queryFn: () => getBracketsByEvent(eventId!),
    enabled,
    refetchInterval: options?.refetchInterval,
  });

  return mapQuery(query, enabled);
}
