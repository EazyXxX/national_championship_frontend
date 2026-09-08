"use client";

import type { RefObject } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { thinScroll } from "@/shared/ui/thin-scroll";
import type { CompetitionRegistrationDto as CompetitionRegistration } from "@/entities/participant";
import type { EventRegistrationWithUser as EventRegistration } from "@/entities/event";
import { disciplineLabel } from "../model/athlete";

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
                        <span className="text-emerald-600 dark:text-emerald-400">Загружен</span>
                      ) : hasDoc === false ? (
                        <span className="text-amber-600 dark:text-amber-400">Не загружен</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {isPaid ? (
                        <span className="text-emerald-600 dark:text-emerald-400">Оплачено</span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400">Не оплачено</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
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
          className={thinScroll("max-h-[600px] overflow-y-auto overflow-x-hidden")}
        >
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
                      {registration.weightCategory.isOpen ? " · открытая" : ""}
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
      ) : (
        <p className="py-4 text-center text-gray-500">
          Не найдено спортсменов по запросу &quot;{searchQuery}&quot;
        </p>
      )}
    </>
  );
}
