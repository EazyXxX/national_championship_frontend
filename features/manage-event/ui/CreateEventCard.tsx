"use client";

import { Button } from "@/shared/ui/button";
import { Plus } from "lucide-react";

export function CreateEventToolbarButton({
  onClick,
  className = "",
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <div className={`w-full shrink-0 sm:w-auto ${className}`.trim()}>
      <Button
        type="button"
        className="h-11 w-full bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)] sm:h-9 sm:w-auto dark:text-white"
        onClick={onClick}
      >
        <Plus className="h-4 w-4" />
        Создать событие
      </Button>
    </div>
  );
}
