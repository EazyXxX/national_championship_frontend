"use client";

import { useQuery } from "@tanstack/react-query";
import { getUserAwards } from "../api/awards";
import { queryError, queryKeys } from "@/shared/lib/query";

/**
 * Награды произвольного пользователя (публичный профиль).
 * Кэшируется — повторные визиты мгновенные.
 */
export function useUserAwards(userId: string | undefined) {
  const enabled = Boolean(userId);
  const query = useQuery({
    queryKey: queryKeys.users.awards(userId ?? ""),
    queryFn: () => getUserAwards(userId!),
    enabled,
  });

  return {
    data: query.data ?? null,
    loading: enabled && query.isLoading,
    error: queryError(query.error),
  };
}
