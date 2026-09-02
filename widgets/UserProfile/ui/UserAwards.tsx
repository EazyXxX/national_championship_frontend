"use client";

import { useEffect, useState } from "react";
import { Loader } from "@/shared/ui/loader";
import { notify } from "@/shared/ui/notify";
import { type AwardDocumentModel } from "@/widgets/AwardsBoard";
import { romanPlace } from "@/widgets/AwardsBoard/lib/awardDocuments";
import { loadUserAwards } from "../lib/loadUserAwards";

type UserAwardsProps = {
  userId: string;
  userName?: string | null;
};

function isPrizePlace(place: number): boolean {
  return place >= 1 && place <= 3;
}

function placeTextClass(place: number): string {
  if (place === 1) return "text-amber-600 dark:text-amber-400 font-semibold";
  if (place === 2) return "text-zinc-500 dark:text-zinc-300 font-semibold";
  if (place === 3) return "text-orange-700 dark:text-orange-400 font-semibold";
  return "text-gray-500 dark:text-gray-400";
}

export function UserAwards({ userId, userName }: UserAwardsProps) {
  const [awards, setAwards] = useState<AwardDocumentModel[] | undefined>(
    undefined,
  );

  useEffect(() => {
    let cancelled = false;
    setAwards(undefined);

    void loadUserAwards({ id: userId, name: userName ?? null })
      .then((list) => {
        if (!cancelled) setAwards(list);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setAwards([]);
        notify.error("Не удалось загрузить награды");
      });

    return () => {
      cancelled = true;
    };
  }, [userId, userName]);

  if (awards === undefined) {
    return (
      <div className="flex justify-center py-3">
        <Loader size="sm" label="Загрузка наград..." />
      </div>
    );
  }

  if (awards.length === 0) {
    return (
      <p className="text-sm text-gray-500 dark:text-gray-400">Нет наград.</p>
    );
  }

  return (
    <ul className="divide-y divide-gray-100 dark:divide-gray-700">
      {awards.map((doc) => {
        const placed = isPrizePlace(doc.place);
        const placeText = placed ? `${romanPlace(doc.place)} место` : "Участие";
        return (
          <li key={doc.id} className="py-2.5 first:pt-0 last:pb-0">
            <p className="truncate text-sm font-semibold leading-snug text-gray-900 dark:text-white">
              {doc.eventTitle}
            </p>
            <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
              <span className={placeTextClass(doc.place)}>{placeText}</span>
              {doc.disciplineTitle ? ` · ${doc.disciplineTitle}` : ""}
              {doc.categoryLabel ? ` · ${doc.categoryLabel}` : ""}
            </p>
            {doc.eventDate && (
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                {doc.eventDate}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
