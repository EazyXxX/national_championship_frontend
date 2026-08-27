import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { mapGender } from "@/shared/lib/mapGender";
import type { BracketDto } from "../model/types";

export type { BracketDto, BracketFight } from "../model/types";

function mapBracket(raw: BracketDto): BracketDto {
  return {
    ...raw,
    weightCategory: {
      ...raw.weightCategory,
      gender: mapGender(raw.weightCategory?.gender),
      ageGroup: raw.weightCategory?.ageGroup ?? { name: "" },
      discipline: raw.weightCategory?.discipline ?? { displayName: "" },
    },
    fights: raw.fights ?? [],
  };
}

export async function getBracketsByEvent(eventId: string): Promise<BracketDto[]> {
  const list = await apiFetch<BracketDto[]>(endpoints.brackets.byEvent(eventId));
  return (list ?? []).map(mapBracket);
}

export async function generateBrackets(
  eventId: string,
  weightCategoryId?: string,
) {
  return apiFetch(endpoints.brackets.generate(eventId), {
    method: "POST",
    body: weightCategoryId ? { weightCategoryId } : {},
  });
}

export async function deleteBracket(
  eventId: string,
  bracketId: string,
): Promise<void> {
  await apiFetch<void>(endpoints.brackets.byId(eventId, bracketId), {
    method: "DELETE",
  });
}
