import { apiFetch } from "@/shared/api/http";
import type { EventDto } from "@/entities/event/model/types";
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
  return apiFetch<JudgeDto[]>("/judges");
}

export async function getJudgesByEvent(eventId: string): Promise<JudgeDto[]> {
  return apiFetch<JudgeDto[]>(`/events/${eventId}/judges`);
}

export async function getMyJudgeEvents(): Promise<EventDto[]> {
  const assignments = await apiFetch<EventJudgeAssignment[]>(
    "/judges/me/events",
  );
  return (assignments ?? [])
    .map((assignment) => {
      const event = assignment.event;
      if (!event?.id) return null;
      const imageUrls =
        event.images?.map((image) => image.imageUrl).filter(Boolean) ?? [];
      return {
        ...event,
        imageUrls,
      } as EventDto & { imageUrls?: string[] };
    })
    .filter((event): event is EventDto & { imageUrls?: string[] } =>
      Boolean(event),
    );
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
