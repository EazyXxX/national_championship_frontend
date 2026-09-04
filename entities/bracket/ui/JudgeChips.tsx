"use client";

import { Check } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export function JudgeNameBadge({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex max-w-full truncate rounded-full bg-[var(--main-blue)]/15 px-2.5 py-0.5 text-xs font-medium text-[var(--main-blue)] dark:text-blue-200">
      {children}
    </span>
  );
}

export function JudgeSelectChips<T extends { id: string }>({
  judges,
  selectedIds,
  onToggle,
  nameOf,
}: {
  judges: T[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  nameOf: (judge: T) => string;
}) {
  const selected = judges.filter((judge) => selectedIds.includes(judge.id));

  return (
    <div className="space-y-4">
      <section>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          Выбраны
        </p>
        {selected.length === 0 ? (
          <p className="rounded-md border border-dashed border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
            Пока никто не выбран
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {selected.map((judge) => (
              <button
                key={judge.id}
                type="button"
                onClick={() => onToggle(judge.id)}
                className="rounded-full bg-[var(--main-blue)] px-3 py-1 text-sm text-white hover:opacity-90"
              >
                {nameOf(judge)}
              </button>
            ))}
          </div>
        )}
      </section>
      <section>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          Все судьи
        </p>
        <div className="max-h-[240px] overflow-y-auto rounded-md border">
          {judges.map((judge) => {
            const on = selectedIds.includes(judge.id);
            return (
              <button
                key={judge.id}
                type="button"
                onClick={() => onToggle(judge.id)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 border-b px-3 py-2.5 text-left text-sm last:border-b-0",
                  on
                    ? "bg-[var(--main-blue)]/10"
                    : "text-muted-foreground hover:bg-muted/40",
                )}
              >
                <span className={on ? "font-medium text-foreground" : undefined}>
                  {nameOf(judge)}
                </span>
                {on ? (
                  <Check className="h-4 w-4 shrink-0 text-[var(--main-blue)]" />
                ) : (
                  <span className="text-xs">Добавить</span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
