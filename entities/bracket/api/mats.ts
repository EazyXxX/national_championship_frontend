import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import type { MatDto, MatJudgeAssignment } from "../model/types";

export type { MatDto, MatJudgeAssignment };

export async function getMatsByEvent(eventId: string): Promise<MatDto[]> {
  return apiFetch<MatDto[]>(endpoints.mats.byEvent(eventId));
}

export async function getMyMatsByEvent(eventId: string): Promise<MatDto[]> {
  return apiFetch<MatDto[]>(endpoints.mats.myByEvent(eventId));
}

export async function createMat(
  eventId: string,
  data: { name: string; number: number },
): Promise<MatDto> {
  return apiFetch<MatDto>(endpoints.mats.byEvent(eventId), {
    method: "POST",
    body: data,
  });
}

export async function updateMat(
  matId: string,
  data: { name?: string; number?: number },
): Promise<MatDto> {
  return apiFetch<MatDto>(endpoints.mats.byId(matId), {
    method: "PATCH",
    body: data,
  });
}

export async function deleteMat(matId: string): Promise<void> {
  await apiFetch<void>(endpoints.mats.byId(matId), { method: "DELETE" });
}

export async function assignJudgeToMat(
  matId: string,
  judgeId: string,
  role?: string | null,
): Promise<MatJudgeAssignment> {
  return apiFetch<MatJudgeAssignment>(endpoints.mats.judge(matId, judgeId), {
    method: "POST",
    body: role ? { role } : {},
  });
}

export async function removeJudgeFromMat(
  matId: string,
  judgeId: string,
): Promise<void> {
  await apiFetch<void>(endpoints.mats.judge(matId, judgeId), {
    method: "DELETE",
  });
}
