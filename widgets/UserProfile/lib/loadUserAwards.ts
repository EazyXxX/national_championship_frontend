import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import type { AwardDocumentModel } from "@/widgets/AwardsBoard/lib/awardDocuments";

export async function loadUserAwards(userId: string): Promise<AwardDocumentModel[]> {
  try {
    // Try to fetch awards from API if endpoint exists
    const awards = await apiFetch<AwardDocumentModel[]>(
      `/api/users/${userId}/awards`,
      { auth: true },
    );
    return awards ?? [];
  } catch (error) {
    // Fallback: return empty array if endpoint doesn't exist
    console.debug("Awards endpoint not available", error);
    return [];
  }
}
