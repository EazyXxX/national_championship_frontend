import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { formatDate } from "@/shared/lib/date/formatDate";
import type { AwardDocumentModel } from "../model/types";

export type UserAwardDto = {
  id: string;
  kind: "certificate" | "diploma";
  athleteName: string;
  organization: string | null;
  eventTitle: string;
  eventDate: string;
  eventDateAt: string | null;
  eventLocation: string;
  categoryLabel: string;
  disciplineTitle: string;
  place: number;
  placeLabel: string;
};

function toAwardDocument(dto: UserAwardDto): AwardDocumentModel {
  return {
    id: dto.id,
    kind: dto.kind,
    athleteName: dto.athleteName,
    organization: dto.organization ?? "",
    eventTitle: dto.eventTitle,
    // Готовая строка от бэкенда отформатирована в его таймзоне; для показа
    // пользователю рендерим дату из ISO-значения в таймзоне браузера —
    // как везде в приложении. Строка остаётся запасной для старых записей.
    eventDate:
      dto.eventDateAt && !isNaN(new Date(dto.eventDateAt).getTime())
        ? formatDate(dto.eventDateAt)
        : dto.eventDate,
    eventLocation: dto.eventLocation,
    categoryLabel: dto.categoryLabel,
    disciplineTitle: dto.disciplineTitle,
    place: dto.place,
    placeLabel: dto.placeLabel,
  };
}

export async function getMyAwards(): Promise<AwardDocumentModel[]> {
  const list = await apiFetch<UserAwardDto[]>(endpoints.awards.me);
  return (list ?? []).map(toAwardDocument);
}

export async function getUserAwards(
  userId: string,
): Promise<AwardDocumentModel[]> {
  const list = await apiFetch<UserAwardDto[]>(endpoints.awards.byUser(userId), {
    auth: false,
  });
  return (list ?? []).map(toAwardDocument);
}
