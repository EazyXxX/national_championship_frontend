import { getMyAwards, type AwardDocumentModel } from "@/entities/award";

export async function loadMyAwards(): Promise<AwardDocumentModel[]> {
  return getMyAwards();
}
