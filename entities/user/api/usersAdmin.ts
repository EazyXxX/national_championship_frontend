import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import type { UserProfile } from "../model/types";

export const USERS_LIST_PAGE_SIZE = 20;

export type UpdateUserRolesInput = {
  isRegistrar?: boolean;
  isJudge?: boolean;
  isAdmin?: boolean;
};

export type PaginatedUsers = {
  items: UserProfile[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
};

export type ListUsersQuery = {
  q?: string;
  page?: number;
  limit?: number;
};

export async function listUsers(
  query?: ListUsersQuery,
): Promise<PaginatedUsers> {
  return apiFetch<PaginatedUsers>(
    endpoints.users.list({
      q: query?.q,
      page: query?.page,
      limit: query?.limit ?? USERS_LIST_PAGE_SIZE,
    }),
  );
}

export async function updateUserRoles(
  userId: string,
  input: UpdateUserRolesInput,
): Promise<UserProfile> {
  return apiFetch<UserProfile>(endpoints.users.roles(userId), {
    method: "PATCH",
    body: input,
  });
}
