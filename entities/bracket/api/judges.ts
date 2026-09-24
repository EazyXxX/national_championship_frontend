import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { mapEvent, type EventDto } from "@/entities/event";
import type { JudgeDto } from "../model/types";

export type { JudgeDto };

type EventJudgeAssignment = {
  id: string;
  eventId: string;
  judgeId?: string;
  judge?: JudgeDto;
  event?: EventDto & {
    images?: Array<{ imageUrl: string }>;
  };
};

function mapEventJudges(
  rows: EventJudgeAssignment[] | JudgeDto[] | null,
): JudgeDto[] {
  return (rows ?? []).flatMap((row) => {
    if ("judge" in row && row.judge?.id) {
      return [row.judge];
    }
    if ("firstName" in row && "lastName" in row && row.id) {
      return [row];
    }
    return [];
  });
}

export async function getJudges(): Promise<JudgeDto[]> {
  return apiFetch<JudgeDto[]>(endpoints.judges.list);
}

export async function getJudgesByEvent(eventId: string): Promise<JudgeDto[]> {
  const rows = await apiFetch<EventJudgeAssignment[]>(
    endpoints.judges.byEvent(eventId),
  );
  return mapEventJudges(rows);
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
