"use client";

import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { isPlatformAdmin, useMe } from "@/entities/user";
import { cn } from "@/shared/lib/utils";

/**
 * Ссылка «Статистика соревнования» для админских экранов.
 * Живёт в features: знает про права доступа и админский маршрут статистики,
 * поэтому не может располагаться в shared (границы FSD).
 */
export function StatsLink({
  eventId,
  className,
}: {
  eventId: string;
  className?: string;
}) {
  const { me } = useMe();

  if (!eventId || !isPlatformAdmin(me)) return null;

  return (
    <Link
      href={`/admin/${eventId}/stats`}
      className={cn(
        "mt-2 inline-flex items-center gap-1 text-sm text-[var(--main-blue)] underline-offset-2 hover:underline",
        className,
      )}
    >
      <BarChart3 className="h-3.5 w-3.5" />
      Статистика соревнования
    </Link>
  );
}
