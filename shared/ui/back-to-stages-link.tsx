"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { isPlatformAdmin, useMe } from "@/entities/user";
import { cn } from "@/shared/lib/utils";

export function BackToStagesLink({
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
      href={`/admin/${eventId}`}
      className={cn(
        "mt-2 inline-flex items-center gap-1 text-sm text-[var(--main-blue)] underline-offset-2 hover:underline",
        className,
      )}
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      К этапам соревнования
    </Link>
  );
}
