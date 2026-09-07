"use client";

import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover";
import { cn } from "@/shared/lib/utils";
import {
  BASE_COLUMNS,
  FLAT_ONLY_COLUMNS,
  GROUP_BY_OPTIONS,
  type FightsColumnId,
  type FightsDisplayPrefs,
  type FightsGroupBy,
} from "../model/display-prefs";

type DisplaySettingsProps = {
  prefs: FightsDisplayPrefs;
  onGroupByChange: (groupBy: FightsGroupBy) => void;
  onColumnChange: (id: FightsColumnId, visible: boolean) => void;
  onReset: () => void;
};

function ColumnBadge({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
}

export function DisplaySettings({
  prefs,
  onGroupByChange,
  onColumnChange,
  onReset,
}: DisplaySettingsProps) {
  const isFlat = prefs.groupBy === "none";
  const columnOptions = isFlat
    ? [...BASE_COLUMNS, ...FLAT_ONLY_COLUMNS]
    : BASE_COLUMNS;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" size="sm" variant="outline" className="gap-1.5">
          <SlidersHorizontal className="size-3.5" />
          Отображение
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-4 p-3">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Группировка</p>
          <div className="flex flex-col gap-1">
            {GROUP_BY_OPTIONS.map((option) => {
              const active = prefs.groupBy === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted",
                  )}
                  onClick={() => onGroupByChange(option.value)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Колонки</p>
          <div className="flex flex-wrap gap-1.5">
            {columnOptions.map((col) => (
              <ColumnBadge
                key={col.id}
                label={col.label}
                active={prefs.columns[col.id]}
                onClick={() => onColumnChange(col.id, !prefs.columns[col.id])}
              />
            ))}
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="w-full text-muted-foreground"
          onClick={onReset}
        >
          Сбросить
        </Button>
      </PopoverContent>
    </Popover>
  );
}
