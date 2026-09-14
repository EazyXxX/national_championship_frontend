"use client";

import { useQuery } from "@tanstack/react-query";
import { getJudgesByEvent, getJudges } from "../api/judges";
import { mapQuery, queryKeys } from "@/shared/lib/query";

/** Судьи, назначенные на событие. Кэшируется между экранами админки. */
export function useEventJudges(
  eventId: string | undefined,
  options?: { enabled?: boolean },
) {
  const enabled = Boolean(eventId) && (options?.enabled ?? true);
  const query = useQuery({
    queryKey: queryKeys.judges.byEvent(eventId ?? ""),
    queryFn: () => getJudgesByEvent(eventId!),
    enabled,
  });

  return mapQuery(query, enabled);
}

/** Полный список судей платформы (для выбора при назначении на событие). */
export function useAllJudges(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const query = useQuery({
    queryKey: queryKeys.judges.list,
    queryFn: getJudges,
    enabled,
  });

  return mapQuery(query, enabled);
}
