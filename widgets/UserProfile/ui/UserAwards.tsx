"use client";

import { Loader } from "@/shared/ui/loader";
import { useUserAwards } from "@/entities/award";
import { AwardSummary } from "@/widgets/AwardsBoard";

type UserAwardsProps = {
  userId: string;
  userName?: string | null;
};

export function UserAwards({ userId }: UserAwardsProps) {
  const { data: awards, loading } = useUserAwards(userId);

  if (loading) {
    return (
      <div className="flex justify-center py-3">
        <Loader size="sm" label="Загрузка наград..." />
      </div>
    );
  }

  if (!awards || awards.length === 0) {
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
