import type { UseQueryResult } from "@tanstack/react-query";
import { queryError } from "./queryError";

export function mapQuery<T>(
  query: UseQueryResult<T>,
  enabled = true,
) {
  return {
    data: query.data ?? null,
    loading: enabled && query.isLoading,
    error: queryError(query.error),
    refetch: async () => {
      if (!enabled) return null;
      const result = await query.refetch();
      return result.data ?? null;
    },
  };
}
