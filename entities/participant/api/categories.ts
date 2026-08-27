import { apiFetch } from "@/shared/api/http";
import { mapGender, toApiGender } from "@/shared/lib/mapGender";
import type { WeightCategoryDto } from "../model/types";

function mapCategory(raw: WeightCategoryDto | null): WeightCategoryDto | null {
  if (!raw) return null;
  return {
    ...raw,
    gender: mapGender(raw.gender),
    ageGroup: raw.ageGroup ?? {
      id: "",
      name: "",
      minAge: 0,
      maxAge: 0,
    },
    discipline: raw.discipline ?? {
      id: "",
      name: "",
      displayName: "",
    },
  };
}

export async function findWeightCategory(params: {
  age: number;
  weight: number;
  gender: string;
  disciplineName: string;
}): Promise<WeightCategoryDto | null> {
  const query = new URLSearchParams({
    age: String(params.age),
    weight: String(params.weight),
    gender: toApiGender(params.gender),
    disciplineName: params.disciplineName,
  });
  const found = await apiFetch<WeightCategoryDto | null>(
    `/categories/weight-categories/find?${query.toString()}`,
    { auth: false },
  );
  return mapCategory(found);
}
