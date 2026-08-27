"use client";

import { useCallback, useEffect, useState } from "react";
import { getMe } from "@/entities/user/api/auth";
import type { UserProfile } from "@/entities/user/model/types";
import { useAuthStore } from "@/features/auth/model/auth.store";

type MeQueryResult = {
  data?: { me: UserProfile } | null;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<UserProfile | null>;
};

/** REST `GET /auth/me` with Apollo-compatible `{ data: { me } }` shape. */
export const useMe = (options?: { skip?: boolean }): MeQueryResult => {
  const skip = options?.skip ?? false;
  const token = useAuthStore((s) => s.token);
  const isAuthorized = useAuthStore((s) => s.isAuthorized);
  const [me, setMe] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(!skip && isAuthorized);
  const [error, setError] = useState<Error | null>(null);

  const refetch = useCallback(async () => {
    if (skip || !token) {
      setMe(null);
      setLoading(false);
      setError(null);
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const profile = await getMe();
      setMe(profile);
      setLoading(false);
      return profile;
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      setMe(null);
      setError(e);
      setLoading(false);
      return null;
    }
  }, [skip, token]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    data: me ? { me } : null,
    loading,
    error,
    refetch,
  };
};
