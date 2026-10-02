"use client";

import { useQuery } from "@tanstack/react-query";
import { getUserProfile } from "../api/usersAdmin";
import { mapQuery, queryKeys } from "@/shared/lib/query";

/**
 * Полный профиль пользователя для админских экранов: email, `emailVerified`,
 * `idDoc`. Публичная ручка профиля эти поля не отдаёт (152-ФЗ), поэтому
 * карточка участника спрашивает админскую ручку отдельным ключом.
 */
export function useUserProfile(userId: string | undefined, enabled = true) {
  const active = enabled && Boolean(userId);
  const query = useQuery({
    queryKey: queryKeys.users.adminProfile(userId ?? ""),
    queryFn: () => getUserProfile(userId!),
    enabled: active,
  });
  return mapQuery(query, active);
}
