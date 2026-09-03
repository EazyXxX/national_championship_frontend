"use client";

import { useEffect, useState } from "react";
import { Loader } from "@/shared/ui/loader";
import { notify } from "@/shared/ui/notify";
import { AwardSummary, type AwardDocumentModel } from "@/widgets/AwardsBoard";
import { loadUserAwards } from "../lib/loadUserAwards";

type UserAwardsProps = {
  userId: string;
  userName?: string | null;
};

export function UserAwards({ userId }: UserAwardsProps) {
  const [awards, setAwards] = useState<AwardDocumentModel[] | undefined>(
    undefined,
  );

  useEffect(() => {
    let cancelled = false;
    setAwards(undefined);

    void loadUserAwards({ id: userId })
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
  }, [userId]);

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
      {awards.map((doc) => (
        <li key={doc.id} className="py-2.5 first:pt-0 last:pb-0">
          <AwardSummary doc={doc} />
        </li>
      ))}
    </ul>
  );
}
