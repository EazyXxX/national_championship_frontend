"use client";

import { useQuery } from "@tanstack/react-query";
import { getPublicProfile } from "../api/profile";
import { mapQuery, queryKeys } from "@/shared/lib/query";

/** Публичный профиль пользователя. Кэшируется — повторные визиты мгновенные. */
export function usePublicProfile(userId: string | undefined) {
  const enabled = Boolean(userId);
  const query = useQuery({
    queryKey: queryKeys.users.profile(userId ?? ""),
    queryFn: () => getPublicProfile(userId!),
    enabled,
  });
  return mapQuery(query, enabled);
}
