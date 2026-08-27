import { apiFetch } from "@/shared/api/http";
import type { JudgeDto } from "../model/types";

export type { JudgeDto };

export async function getJudges(): Promise<JudgeDto[]> {
  return apiFetch<JudgeDto[]>("/judges");
}

export async function getJudgesByEvent(eventId: string): Promise<JudgeDto[]> {
  return apiFetch<JudgeDto[]>(`/events/${eventId}/judges`);
}

export async function assignJudgeToEvent(
  eventId: string,
  judgeId: string,
): Promise<unknown> {
  return apiFetch(`/events/${eventId}/judges/${judgeId}`, { method: "POST" });
}

export async function removeJudgeFromEvent(
  eventId: string,
  judgeId: string,
): Promise<void> {
  await apiFetch<void>(`/events/${eventId}/judges/${judgeId}`, {
    method: "DELETE",
  });
}
