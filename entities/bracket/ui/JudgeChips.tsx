"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Checkbox } from "@/shared/ui/checkbox";
import { SearchInput } from "@/shared/ui/search-input";
import { thinScroll } from "@/shared/ui/thin-scroll";

export function JudgeNameBadge({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex max-w-full truncate rounded-full border border-[var(--main-blue)]/25 bg-[var(--main-blue)]/15 px-2.5 py-0.5 text-xs font-semibold text-[var(--main-blue)] dark:border-blue-400/35 dark:bg-blue-500/20 dark:text-blue-100">
      {children}
    </span>
  );
}

/** Shared contentClassName for judge-assignment modals (desktop card size). */
export const JUDGE_SELECT_MODAL_CLASS =
  "w-full lg:max-w-3xl lg:h-[min(36rem,85dvh)]";

export function JudgeSelectChips<T extends { id: string }>({
  judges,
  selectedIds,
  onToggle,
  onSelectedIdsChange,
  nameOf,
  otherAssignmentOf,
  selectedLabel = "Выбраны",
}: {
  judges: T[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  /** Для «выбрать / снять всех»; если нет — bulk-действия скрыты */
  onSelectedIdsChange?: (ids: string[]) => void;
  nameOf: (judge: T) => string;
  /** Подпись вроде «Ковёр 2», если судья уже назначен куда-то ещё */
  otherAssignmentOf?: (judge: T) => string | null | undefined;
  selectedLabel?: string;
}) {
  const [query, setQuery] = useState("");
  const selectedSet = new Set(selectedIds);
  const selected = judges.filter((judge) => selectedSet.has(judge.id));
  const normalized = query.trim().toLowerCase();

  const filtered = (
    normalized
      ? judges.filter((judge) =>
          nameOf(judge).toLowerCase().includes(normalized),
        )
      : judges
  )
    .slice()
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b), "ru"));

  const visibleIds = filtered.map((judge) => judge.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));

  const selectVisible = () => {
    if (!onSelectedIdsChange) return;
    const next = new Set(selectedIds);
    for (const id of visibleIds) next.add(id);
    onSelectedIdsChange([...next]);
  };

  const clearSelected = () => {
    onSelectedIdsChange?.([]);
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-2 sm:gap-3">
      <section className="shrink-0 hidden sm:block">
        <div className="mb-1.5 flex min-h-4 items-center justify-between gap-2 sm:mb-2">
          <p className="min-w-0 truncate text-xs font-medium text-muted-foreground">
            {selectedLabel}
            {selected.length > 0 ? ` · ${selected.length}` : ""}
          </p>
          {onSelectedIdsChange ? (
            <button
              type="button"
              className="shrink-0 text-xs text-muted-foreground hover:text-foreground hover:underline disabled:pointer-events-none disabled:opacity-40"
              disabled={selected.length === 0}
              onClick={clearSelected}
            >
              Снять всех
            </button>
          ) : null}
        </div>
        <div
          className={thinScroll(
            // Одна высота на всех ширинах (5.5rem = 88px): прежде на телефоне
            // контейнер был 64px и 2–3 строки мелких чипов в него не
            // помещались — прокрутка обрезала выбранных судей.
            "h-[5.5rem] overflow-y-auto rounded-md border border-dashed border-border/80 px-2.5 py-2",
          )}
        >
          {selected.length === 0 ? (
            <p className="flex h-full items-center text-xs text-muted-foreground">
              Пока никого нет — отметьте в списке ниже
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {selected.map((judge) => (
                <button
                  key={judge.id}
                  type="button"
                  onClick={() => onToggle(judge.id)}
                  // Единые размеры чипа на всех ширинах: на телефоне
                  // text-xs + py-0.5 были слишком мелкими для тапа.
                  className="inline-flex h-7 max-w-full items-center gap-1 rounded-full bg-[var(--main-blue)] pl-3 pr-2 text-xs font-medium text-white hover:opacity-90"
                  aria-label={`Убрать ${nameOf(judge)}`}
                >
                  <span className="truncate">{nameOf(judge)}</span>
                  <X className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="flex min-h-0 flex-1 flex-col">
        <div className="mb-1.5 flex min-h-4 shrink-0 items-center justify-between gap-2 sm:mb-2">
          <p className="min-w-0 truncate text-xs font-medium text-muted-foreground">
            Все судьи
            {normalized && filtered.length !== judges.length
              ? ` · ${filtered.length} из ${judges.length}`
              : ` · ${judges.length}`}
          </p>
          {onSelectedIdsChange && judges.length > 0 ? (
            <button
              type="button"
              className="shrink-0 text-xs text-[var(--main-blue)] hover:underline disabled:pointer-events-none disabled:opacity-40"
              disabled={filtered.length === 0 || allVisibleSelected}
              onClick={selectVisible}
            >
              {normalized ? "Выбрать найденных" : "Выбрать всех"}
            </button>
          ) : null}
        </div>

        <SearchInput
          wrapperClassName="mb-2 shrink-0"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onClear={() => setQuery("")}
          placeholder="Найти по ФИО"
          aria-label="Поиск судей"
        />

        <div
          className={thinScroll(
            "min-h-0 flex-1 overflow-y-auto rounded-md border",
          )}
        >
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              {judges.length === 0
                ? "Нет доступных судей"
                : "Никого не найдено"}
            </p>
          ) : (
            filtered.map((judge) => {
              const on = selectedSet.has(judge.id);
              const other = otherAssignmentOf?.(judge)?.trim() || null;
              const label = nameOf(judge);
              return (
                <label
                  key={judge.id}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-start gap-3 border-b px-3 py-3 last:border-b-0 sm:min-h-0 sm:py-2.5",
                    on ? "bg-[var(--main-blue)]/10" : "hover:bg-muted/40",
                  )}
                >
                  <Checkbox
                    checked={on}
                    onCheckedChange={() => onToggle(judge.id)}
                    className="mt-0.5"
                    aria-label={label}
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate text-sm",
                        on
                          ? "font-medium text-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {label}
                    </span>
                    {other ? (
                      <span className="mt-0.5 block truncate text-xs text-amber-700 dark:text-amber-300">
                        уже назначен на «{other}»
                      </span>
                    ) : null}
                  </span>
                </label>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
