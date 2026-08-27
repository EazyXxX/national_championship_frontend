import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { mapEvent, type EventDto } from "@/entities/event";
import type { JudgeDto } from "../model/types";

export type { JudgeDto };

type EventJudgeAssignment = {
  id: string;
  eventId: string;
  event?: EventDto & {
    images?: Array<{ imageUrl: string }>;
  };
};

export async function getJudges(): Promise<JudgeDto[]> {
  return apiFetch<JudgeDto[]>(endpoints.judges.list);
}

export async function getJudgesByEvent(eventId: string): Promise<JudgeDto[]> {
  return apiFetch<JudgeDto[]>(endpoints.judges.byEvent(eventId));
}

export async function getMyJudgeEvents(): Promise<EventDto[]> {
  const assignments = await apiFetch<EventJudgeAssignment[]>(
    endpoints.judges.myEvents,
  );
  return (assignments ?? [])
    .map((assignment) => {
      if (!assignment.event?.id) return null;
      return mapEvent(assignment.event);
    })
    .filter((event): event is EventDto => Boolean(event));
}

export async function assignJudgeToEvent(
  eventId: string,
  judgeId: string,
): Promise<unknown> {
  return apiFetch(endpoints.judges.onEvent(eventId, judgeId), {
    method: "POST",
  });
}

export async function removeJudgeFromEvent(
  eventId: string,
  judgeId: string,
): Promise<void> {
  await apiFetch<void>(endpoints.judges.onEvent(eventId, judgeId), {
    method: "DELETE",
  });
}
