import { apiFetch } from "@/shared/api/http";
import type { UserProfile } from "../model/types";

export type PublicUserProfile = {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  organization?: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function getPublicProfile(
  userId: string,
): Promise<PublicUserProfile> {
  return apiFetch<PublicUserProfile>(`/users/${userId}/profile`, {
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
  return apiFetch<UserProfile>("/users/me", {
    method: "PATCH",
    body: input,
  });
}

export async function uploadAvatar(file: File): Promise<UserProfile> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<UserProfile>("/users/me/avatar", {
    method: "PATCH",
    body: formData,
  });
}

export async function removeAvatar(): Promise<UserProfile> {
  return apiFetch<UserProfile>("/users/me/avatar", {
    method: "DELETE",
  });
}

export async function uploadIdDoc(file: File): Promise<UserProfile> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<UserProfile>("/users/me/iddoc", {
    method: "PATCH",
    body: formData,
  });
}

export async function removeIdDoc(): Promise<UserProfile> {
  return apiFetch<UserProfile>("/users/me/iddoc", {
    method: "DELETE",
  });
}
