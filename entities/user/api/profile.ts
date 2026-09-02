import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import type { UserProfile } from "../model/types";

export type PublicUserProfile = {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  idDoc?: string | null;
  organization?: string | null;
  createdAt: string;
  updatedAt: string;
  emailVerified?: boolean;
};

export async function getPublicProfile(
  userId: string,
): Promise<PublicUserProfile> {
  return apiFetch<PublicUserProfile>(endpoints.users.publicProfile(userId), {
    auth: false,
  });
}

export type UpdateProfileInput = {
  name?: string | null;
  organization?: string | null;
  gender?: "male" | "female" | null;
  dateOfBirth?: string | null;
};

export async function updateProfile(
  input: UpdateProfileInput,
): Promise<UserProfile> {
  return apiFetch<UserProfile>(endpoints.users.me, {
    method: "PATCH",
    body: input,
  });
}

export async function uploadAvatar(file: File): Promise<UserProfile> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<UserProfile>(endpoints.users.avatar, {
    method: "PATCH",
    body: formData,
  });
}

export async function removeAvatar(): Promise<UserProfile> {
  return apiFetch<UserProfile>(endpoints.users.avatar, {
    method: "DELETE",
  });
}

export async function uploadIdDoc(file: File): Promise<UserProfile> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<UserProfile>(endpoints.users.idDoc, {
    method: "PATCH",
    body: formData,
  });
}

export async function removeIdDoc(): Promise<UserProfile> {
  return apiFetch<UserProfile>(endpoints.users.idDoc, {
    method: "DELETE",
  });
}
