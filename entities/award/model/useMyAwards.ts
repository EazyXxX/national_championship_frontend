"use client";

import { useQuery } from "@tanstack/react-query";
import { getMyAwards } from "../api/awards";
import { queryError, queryKeys } from "@/shared/lib/query";

/**
 * Награды текущего пользователя. Кэшируется — повторные визиты в
 * «Мои награды» мгновенные, фоновые refetch не сбрасывают контент.
 */
export function useMyAwards() {
  const query = useQuery({
    queryKey: queryKeys.users.myAwards,
    queryFn: getMyAwards,
  });

  return {
    data: query.data ?? null,
    loading: query.isLoading,
    error: queryError(query.error),
  };
}
