import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { getQueryClient, queryKeys } from "@/shared/lib/query";
import type { MatDto, MatJudgeAssignment } from "../model/types";

export type { MatDto, MatJudgeAssignment };

function invalidateMatQueries() {
  void getQueryClient().invalidateQueries({ queryKey: queryKeys.mats.all });
}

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
  const mat = await apiFetch<MatDto>(endpoints.mats.byEvent(eventId), {
    method: "POST",
    body: data,
  });
  invalidateMatQueries();
  return mat;
}

export async function updateMat(
  matId: string,
  data: { name?: string; number?: number },
): Promise<MatDto> {
  const mat = await apiFetch<MatDto>(endpoints.mats.byId(matId), {
    method: "PATCH",
    body: data,
  });
  invalidateMatQueries();
  return mat;
}

export async function deleteMat(matId: string): Promise<void> {
  await apiFetch<void>(endpoints.mats.byId(matId), { method: "DELETE" });
  invalidateMatQueries();
}

export async function assignJudgeToMat(
  matId: string,
  judgeId: string,
  role?: string | null,
): Promise<MatJudgeAssignment> {
  const assignment = await apiFetch<MatJudgeAssignment>(
    endpoints.mats.judge(matId, judgeId),
    {
      method: "POST",
      body: role ? { role } : {},
    },
  );
  invalidateMatQueries();
  return assignment;
}

export async function removeJudgeFromMat(
  matId: string,
  judgeId: string,
): Promise<void> {
  await apiFetch<void>(endpoints.mats.judge(matId, judgeId), {
    method: "DELETE",
  });
  invalidateMatQueries();
}
