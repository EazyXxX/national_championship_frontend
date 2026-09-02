import {
  athleteDisplayName,
  formatPlaceLabel,
  type RankedAthlete,
} from "@/entities/bracket";

export type AwardKind = "certificate" | "diploma";

export type AwardDocumentModel = {
  id: string;
  kind: AwardKind;
  athleteName: string;
  organization: string;
  eventTitle: string;
  eventDate: string;
  eventLocation: string;
  categoryLabel: string;
  disciplineTitle: string;
  place: number;
  placeLabel: string;
};

type EventInfo = {
  title: string;
  date: string;
  location: string;
};

export function awardCategoryLabel(weightCategory: {
  gender?: string;
  label?: string;
  ageGroup?: { name?: string };
}): string {
  const gender =
    weightCategory.gender === "FEMALE" ? "Женщины" : "Мужчины";
  return [
    weightCategory.ageGroup?.name,
    gender,
    weightCategory.label ? `${weightCategory.label} кг` : null,
  ]
    .filter(Boolean)
    .join(" • ");
}

export function romanPlace(place: number): string {
  if (place === 1) return "I";
  if (place === 2) return "II";
  if (place === 3) return "III";
  return String(place);
}

export function awardHeadline(doc: AwardDocumentModel): string {
  if (doc.kind === "diploma") return `за ${romanPlace(doc.place)} место`;
  return "за участие в соревнованиях";
}

export function documentKindTitle(kind: AwardKind): string {
  return kind === "diploma" ? "Диплом" : "Грамота";
}

export function awardFileName(docs: AwardDocumentModel[]): string {
  const first = docs[0];
  if (!first) return "document.pdf";
  const safeName = first.athleteName.replace(/[\\/:*?"<>|]/g, " ").trim();
  if (docs.length === 1) {
    return `${documentKindTitle(first.kind)} — ${safeName}.pdf`;
  }
  return `Документы — ${safeName}.pdf`;
}

export function documentsForRanking(
  ranking: RankedAthlete[],
  tied: Map<number, number>,
  meta: {
    event: EventInfo;
    categoryLabel: string;
    disciplineTitle: string;
  },
): AwardDocumentModel[] {
  const docs: AwardDocumentModel[] = [];
  for (const row of ranking) {
    const placeLabel = formatPlaceLabel(row.place, tied.get(row.place) ?? 1);
    const base = {
      athleteName: athleteDisplayName(row.participant),
      organization: row.participant.organization?.trim() || "",
      eventTitle: meta.event.title,
      eventDate: meta.event.date,
      eventLocation: meta.event.location,
      categoryLabel: meta.categoryLabel,
      disciplineTitle: meta.disciplineTitle,
      place: row.place,
      placeLabel,
    };
    docs.push({
      ...base,
      id: `${row.participant.id}-certificate`,
      kind: "certificate" as const,
    });
  }
  return docs;
}
