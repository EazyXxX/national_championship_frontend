import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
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
  const found = await apiFetch<WeightCategoryDto | null>(
    endpoints.categories.findWeightCategory({
      age: params.age,
      weight: params.weight,
      gender: toApiGender(params.gender),
      disciplineName: params.disciplineName,
    }),
    { auth: false },
  );
  return mapCategory(found);
}
