import { romanPlace, type AwardDocumentModel } from "../lib/awardDocuments";

function isPrizePlace(place: number): boolean {
  return place >= 1 && place <= 3;
}

function placeTextClass(place: number): string {
  if (place === 1) return "text-amber-600 dark:text-amber-400 font-semibold";
  if (place === 2) return "text-zinc-500 dark:text-zinc-300 font-semibold";
  if (place === 3) return "text-orange-700 dark:text-orange-400 font-semibold";
  return "text-gray-500 dark:text-gray-400";
}

export function AwardSummary({ doc }: { doc: AwardDocumentModel }) {
  const placed = isPrizePlace(doc.place);
  const placeText = placed ? `${romanPlace(doc.place)} место` : "Участие";

  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold leading-snug text-gray-900 dark:text-white">
        {doc.eventTitle}
      </p>
      <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
        <span className={placeTextClass(doc.place)}>{placeText}</span>
        {doc.disciplineTitle ? ` · ${doc.disciplineTitle}` : ""}
        {doc.categoryLabel ? ` · ${doc.categoryLabel}` : ""}
      </p>
      {doc.eventDate ? (
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          {doc.eventDate}
        </p>
      ) : null}
    </div>
  );
}
