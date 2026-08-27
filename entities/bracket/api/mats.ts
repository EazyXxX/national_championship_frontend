import { apiFetch } from "@/shared/api/http";
import type { MatDto, MatJudgeAssignment } from "../model/types";

export type { MatDto, MatJudgeAssignment };

export async function getMatsByEvent(eventId: string): Promise<MatDto[]> {
  return apiFetch<MatDto[]>(`/events/${eventId}/mats`);
}

export async function getMyMatsByEvent(eventId: string): Promise<MatDto[]> {
  return apiFetch<MatDto[]>(`/events/${eventId}/mats/me`);
}

export async function createMat(
  eventId: string,
  data: { name: string; number: number },
): Promise<MatDto> {
  return apiFetch<MatDto>(`/events/${eventId}/mats`, {
    method: "POST",
    body: data,
  });
}

export async function updateMat(
  matId: string,
  data: { name?: string; number?: number },
): Promise<MatDto> {
  return apiFetch<MatDto>(`/mats/${matId}`, {
    method: "PATCH",
    body: data,
  });
}

export async function deleteMat(matId: string): Promise<void> {
  await apiFetch<void>(`/mats/${matId}`, { method: "DELETE" });
}

export async function assignJudgeToMat(
  matId: string,
  judgeId: string,
  role?: string | null,
): Promise<MatJudgeAssignment> {
  return apiFetch<MatJudgeAssignment>(`/mats/${matId}/judges/${judgeId}`, {
    method: "POST",
    body: role ? { role } : {},
  });
}

export async function removeJudgeFromMat(
  matId: string,
  judgeId: string,
): Promise<void> {
  await apiFetch<void>(`/mats/${matId}/judges/${judgeId}`, {
    method: "DELETE",
  });
}
