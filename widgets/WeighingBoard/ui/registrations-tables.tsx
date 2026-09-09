"use client";

import type { RefObject } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { thinScroll } from "@/shared/ui/thin-scroll";
import type { CompetitionRegistrationDto as CompetitionRegistration } from "@/entities/participant";
import type { EventRegistrationWithUser as EventRegistration } from "@/entities/event";
import { disciplineLabel } from "../model/athlete";
import { cn } from "@/shared/lib/utils";

type AllRegistrationsTableProps = {
  registrations: EventRegistration[];
  idDocStatus: Record<string, boolean | undefined>;
  scrollRef: RefObject<HTMLDivElement | null>;
  onSelect: (registration: EventRegistration) => void;
  searchQuery: string;
};

/** Список зарегистрированных на событие, но ещё не взвешенных спортсменов. */
export function AllRegistrationsTable({
  registrations,
  idDocStatus,
  scrollRef,
  onSelect,
  searchQuery,
}: AllRegistrationsTableProps) {
  return (
    <>
      {registrations.length > 0 ? (
        <div ref={scrollRef} className={thinScroll("max-h-[600px] overflow-y-auto")}>
          <ul className="space-y-2 lg:hidden">
            {registrations.map((registration) => {
              const isPaid = registration.isPaid;
              const hasDoc = idDocStatus[registration.user.id];
              return (
                <li key={registration.id}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors hover:bg-muted/50"
                    onClick={() => onSelect(registration)}
                  >
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {registration.user.name || "Без имени"}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium">
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5",
                          hasDoc === true
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : hasDoc === false
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                              : "bg-muted text-muted-foreground",
                        )}
                      >
                        {hasDoc === true
                          ? "Док."
                          : hasDoc === false
                            ? "Нет док."
                            : "Док. —"}
                      </span>
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5",
                          isPaid
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                        )}
                      >
                        {isPaid ? "Опл." : "Не опл."}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="hidden lg:block">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-background">
                <TableRow>
                  <TableHead>Имя</TableHead>
                  <TableHead>Документ</TableHead>
                  <TableHead>Оплата</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {registrations.map((registration) => {
                  const isPaid = registration.isPaid;
                  const hasDoc = idDocStatus[registration.user.id];
                  return (
                    <TableRow
                      key={registration.id}
                      className="cursor-pointer"
                      onClick={() => onSelect(registration)}
                    >
                      <TableCell className="whitespace-normal font-medium">
                        {registration.user.name || "Без имени"}
                      </TableCell>
                      <TableCell>
                        {hasDoc === true ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            Загружен
                          </span>
                        ) : hasDoc === false ? (
                          <span className="text-amber-600 dark:text-amber-400">
                            Не загружен
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {isPaid ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            Оплачено
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400">
                            Не оплачено
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        <p className="py-4 text-center text-gray-500">
          Не найдено спортсменов по запросу &quot;{searchQuery}&quot;
        </p>
      )}
    </>
  );
}

type WeighedTableProps = {
  registrations: CompetitionRegistration[];
  scrollRef: RefObject<HTMLDivElement | null>;
  onEdit: (registration: CompetitionRegistration) => void;
  editDisabled?: boolean;
  searchQuery: string;
};

/** Список уже взвешенных спортсменов. */
export function WeighedTable({
  registrations,
  scrollRef,
  onEdit,
  editDisabled,
  searchQuery,
}: WeighedTableProps) {
  return (
    <>
      {registrations.length > 0 ? (
        <div
          ref={scrollRef}
          className={thinScroll("max-h-[600px] overflow-y-auto")}
        >
          <ul className="space-y-2 lg:hidden">
            {registrations.map((registration) => {
              const p = registration.participant;
              const categoryShort = [
                `${registration.weightCategory.label} кг`,
                registration.weightCategory.ageGroup.name || null,
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <li
                  key={registration.id}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {p.lastName} {p.firstName}
                      {p.middleName ? ` ${p.middleName}` : ""}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      <span className="font-medium tabular-nums text-foreground">
                        {p.weight} кг
                      </span>
                      {categoryShort ? ` · ${categoryShort}` : ""}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={() => onEdit(registration)}
                    disabled={editDisabled}
                    aria-label="Изменить"
                    title="Изменить"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
          <div className="hidden lg:block">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-background">
                <TableRow>
                  <TableHead>ФИО</TableHead>
                  <TableHead>Вес</TableHead>
                  <TableHead>Категория</TableHead>
                  <TableHead className="text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {registrations.map((registration) => {
                  const p = registration.participant;
                  return (
                    <TableRow key={registration.id}>
                      <TableCell className="whitespace-normal font-medium">
                        {p.lastName} {p.firstName} {p.middleName || ""}
                      </TableCell>
                      <TableCell>{p.weight} кг</TableCell>
                      <TableCell className="whitespace-normal">
                        {registration.weightCategory.label} кг
                        {registration.weightCategory.isOpen
                          ? " · открытая"
                          : ""}
                        {registration.weightCategory.ageGroup.name
                          ? ` · ${registration.weightCategory.ageGroup.name}`
                          : ""}
                        {` · ${disciplineLabel(registration.weightCategory.discipline.displayName)}`}
                      </TableCell>
                      <TableCell className="w-10 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => onEdit(registration)}
                          disabled={editDisabled}
                          aria-label="Изменить"
                          title="Изменить"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        <p className="py-4 text-center text-gray-500">
          Не найдено спортсменов по запросу &quot;{searchQuery}&quot;
        </p>
      )}
    </>
  );
}
