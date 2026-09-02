import { getMyAwards } from "@/entities/award";
import type { AwardDocumentModel } from "@/widgets/AwardsBoard/lib/awardDocuments";

export async function loadMyAwards(): Promise<AwardDocumentModel[]> {
  return getMyAwards();
}
