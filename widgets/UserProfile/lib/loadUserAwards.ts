import { getUserAwards, type AwardDocumentModel } from "@/entities/award";

export async function loadUserAwards(user: {
  id: string;
}): Promise<AwardDocumentModel[]> {
  return getUserAwards(user.id);
}
