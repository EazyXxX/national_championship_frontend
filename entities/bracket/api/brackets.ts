import { apiFetch } from "@/shared/api/http";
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
  const list = await apiFetch<BracketDto[]>(`/events/${eventId}/brackets`);
  return (list ?? []).map(mapBracket);
}

export async function generateBrackets(
  eventId: string,
  weightCategoryId?: string,
) {
  return apiFetch(`/events/${eventId}/brackets/generate`, {
    method: "POST",
    body: weightCategoryId ? { weightCategoryId } : {},
  });
}

export async function deleteBracket(
  eventId: string,
  bracketId: string,
): Promise<void> {
  await apiFetch<void>(`/events/${eventId}/brackets/${bracketId}`, {
    method: "DELETE",
  });
}
