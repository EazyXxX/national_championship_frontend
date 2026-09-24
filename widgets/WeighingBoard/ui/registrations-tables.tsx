"use client";

import type { RefObject } from "react";
import { ChevronRight, Pencil } from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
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
        <div>
          <ul className="space-y-2 md:hidden">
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
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {registration.user.name || "Без имени"}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 whitespace-nowrap",
                            hasDoc === true
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                          )}
                        >
                          {hasDoc === true
                            ? "Документ загружен"
                            : "Документ не загружен"}
                        </span>
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 whitespace-nowrap",
                            isPaid
                              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                          )}
                        >
                          {isPaid ? "Оплачено" : "Оплата не выполнена"}
                        </span>
                      </p>
                    </div>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="hidden md:block">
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
                            Документ загружен
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400">
                            Документ не загружен
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {isPaid ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            Оплачено
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400">
                            Оплата не выполнена
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <div ref={scrollRef} />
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
  onQuickEdit: (registration: CompetitionRegistration) => void;
  /**
   * Редактирование закрыто (стадия заблокирована или взвешивание подтверждено).
   * Клик всё равно доходит до модели — там покажется тост с причиной,
   * как у списка «Ожидают взвешивания»; флаг меняет только подсказку.
   */
  editDisabled?: boolean;
  searchQuery: string;
};

/** Список уже взвешенных спортсменов. */
export function WeighedTable({
  registrations,
  scrollRef,
  onEdit,
  onQuickEdit,
  editDisabled,
  searchQuery,
}: WeighedTableProps) {
  // Быстрое перевзвешивание — только на телефонах (шит). На планшетах и
  // десктопе карандаш открывает полное редактирование, как и раньше.
  const isPhone = useMediaQuery("(max-width: 639px)");
  return (
    <>
      {registrations.length > 0 ? (
        <div>
          <ul className="space-y-2 md:hidden">
            {registrations.map((registration) => {
              const p = registration.participant;
              const categoryShort = [
                `${registration.weightCategory.label} кг`,
                registration.weightCategory.ageGroup.name || null,
                disciplineLabel(
                  registration.weightCategory.discipline.displayName,
                ),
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
                    {categoryShort ? (
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {categoryShort}
                      </p>
                    ) : null}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 shrink-0"
                    onClick={() =>
                      (isPhone ? onQuickEdit : onEdit)(registration)
                    }
                    aria-label="Изменить"
                    title={
                      editDisabled ? "Редактирование недоступно" : "Изменить"
                    }
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
          <div className="hidden md:block">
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
                          aria-label="Изменить"
                          title={
                            editDisabled
                              ? "Редактирование недоступно"
                              : "Изменить"
                          }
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
          <div ref={scrollRef} />
        </div>
      ) : (
        <p className="py-4 text-center text-gray-500">
          Не найдено спортсменов по запросу &quot;{searchQuery}&quot;
        </p>
      )}
    </>
  );
}
