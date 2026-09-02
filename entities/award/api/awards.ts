import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import type { AwardDocumentModel } from "@/widgets/AwardsBoard/lib/awardDocuments";

export type UserAwardDto = {
  id: string;
  kind: "certificate" | "diploma";
  athleteName: string;
  organization: string | null;
  eventTitle: string;
  eventDate: string;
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
    eventDate: dto.eventDate,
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
