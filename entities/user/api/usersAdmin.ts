import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import type { UserProfile } from "../model/types";

export type UpdateUserRolesInput = {
  isRegistrar?: boolean;
  isJudge?: boolean;
  isAdmin?: boolean;
};

export async function listUsers(search?: string): Promise<UserProfile[]> {
  return apiFetch<UserProfile[]>(endpoints.users.list({ q: search }));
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
