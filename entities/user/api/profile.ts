import { apiFetch, ApiError } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { withApiBase } from "@/shared/config/api";
import { getToken } from "@/shared/lib/auth";
import type { UserProfile } from "../model/types";

/**
 * Публичная карточка профиля (`GET /users/:id/profile`).
 *
 * Бэкенд отдаёт здесь только общедоступные поля: `email`, `emailVerified` и
 * `idDoc` из ответа исключены (152-ФЗ), поэтому их нет и в типе. Админские
 * экраны добирают их ручкой `GET /users/:id` — см. `useUserProfile`.
 */
export type PublicUserProfile = {
  id: string;
  name: string | null;
  avatar: string | null;
  organization: string | null;
  createdAt: string;
  updatedAt: string;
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

type IdDocStatus = { userId: string; hasIdDoc: boolean };

/**
 * Признак «документ загружен» у произвольного пользователя (152-ФЗ).
 * Взвешивание
 * и карточки профиля спрашивают булев статус вместо ссылки на документ.
 */
export async function getIdDocStatus(userId: string): Promise<IdDocStatus> {
  return apiFetch<IdDocStatus>(endpoints.users.idDocStatus(userId));
}

/**
 * Загружает файл документа в память браузера как blob: статическая раздача
 * /uploads/iddocs закрыта, файл отдаёт только авторизованная ручка API,
 * каждая выдача фиксируется в журнале обращений на бэкенде.
 */
export async function fetchIdDocBlob(userId: string): Promise<Blob> {
  const res = await fetch(withApiBase(endpoints.users.idDocFile(userId)), {
    headers: { Authorization: `Bearer ${getToken() ?? ""}` },
  });
  if (!res.ok) {
    throw new ApiError(
      "Не удалось получить документ",
      res.status,
      await res.text().catch(() => null),
    );
  }
  return res.blob();
}
