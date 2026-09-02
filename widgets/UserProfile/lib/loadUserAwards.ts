import { getUserAwards } from "@/entities/award";
import type { AwardDocumentModel } from "@/widgets/AwardsBoard/lib/awardDocuments";

export async function loadUserAwards(user: {
  id: string;
}): Promise<AwardDocumentModel[]> {
  return getUserAwards(user.id);
}
