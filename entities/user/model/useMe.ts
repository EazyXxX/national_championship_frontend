"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMe } from "../api/auth";
import type { UserProfile } from "./types";
import { useAuthStore } from "@/shared/lib/auth";
import { queryError, queryKeys } from "@/shared/lib/query";

type MeQueryResult = {
  me: UserProfile | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<UserProfile | null>;
};

/** Current user via REST `GET /auth/me`. Shared cache across the tree. */
export const useMe = (options?: { skip?: boolean }): MeQueryResult => {
  const skip = options?.skip ?? false;
  const [mounted, setMounted] = useState(false);
  const token = useAuthStore((s) => s.token);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);

  useEffect(() => {
    setMounted(true);
  }, []);

  const enabled = mounted && hasHydrated && Boolean(token) && !skip;

  const query = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: getMe,
    enabled,
  });

  return {
    me: enabled ? (query.data ?? null) : null,
    loading: !skip && (!mounted || !hasHydrated || (enabled && query.isLoading)),
    error: queryError(query.error),
    refetch: async () => {
      if (!enabled) return null;
      const result = await query.refetch();
      return result.data ?? null;
    },
  };
};
