"use client";

import Link from "next/link";
import {
  getFightStatusColor,
  getFightStatusLabel,
  getFightOutcomeDetails,
  formatFightJudgeName,
  type FightDto,
} from "@/entities/bracket";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { TableCell, TableRow } from "@/shared/ui/table";
import { categoryLabel, matShortLabel } from "../model/group-fights";
import type { FightsColumnVisibility } from "../model/display-prefs";
import { hasStarted } from "../model/use-fights-board";

/** Short display: "Фамилия Имя". */
function fighterName(participant: FightDto["participant1"]): string {
  if (!participant) return "TBD";
  const org = participant.organization ? ` · ${participant.organization}` : "";
  return `${participant.lastName} ${participant.firstName}${org}`;
}

/** Display without club (club goes to tooltip only). */
function fighterShortName(participant: FightDto["participant1"]): string {
  if (!participant) return "TBD";
  return `${participant.lastName} ${participant.firstName}`;
}

/** Card layout for phones/tablets — desktop keeps the dense table. */
export function FightMobileCard({
  fight,
  eventId,
  canOpenDesk,
  columns,
}: {
  fight: FightDto;
  eventId: string;
  canOpenDesk: boolean;
  columns: FightsColumnVisibility;
}) {
  const started = hasStarted(fight);
  const winnerId = fight.winner?.id;
  const isLive = fight.status === "IN_PROGRESS";
  const isBye = fight.isBye && (!fight.participant1 || !fight.participant2);
  const hasParticipants = Boolean(fight.participant1 && fight.participant2);
  const canFight = canOpenDesk && hasParticipants;
  const isCompleted = fight.status === "COMPLETED";
  const outcome = isCompleted ? getFightOutcomeDetails(fight) : null;

  const nameClass = (participant: FightDto["participant1"]) =>
    cn(
      "font-medium leading-snug",
      started &&
        (winnerId === participant?.id
          ? "font-semibold text-emerald-700 dark:text-emerald-300"
          : winnerId
            ? "text-muted-foreground"
            : "text-foreground"),
    );

  // Mobile: только раунд + ковёр/категория если они не в заголовке группы.
  const meta: string[] = [];
  if (columns.round) {
    meta.push(fight.isFinal ? "Финал" : `Р${fight.round}`);
  }
  if (columns.mat) meta.push(matShortLabel(fight));
  if (columns.category) meta.push(categoryLabel(fight));

  return (
    <Card
      className={cn(
        "gap-0 py-0",
        isLive && "border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-900/10",
        fight.isFinal && !isLive && "border-amber-500/30 bg-amber-50/40 dark:bg-amber-900/5",
      )}
    >
      <CardContent className="space-y-2.5 px-3 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1">
            {meta.length > 0 ? (
              <p className="truncate text-xs text-muted-foreground">
                {meta.join(" · ")}
              </p>
            ) : null}
            <div className="space-y-0.5 text-sm">
              <p className={nameClass(fight.participant1)}>
                {fighterShortName(fight.participant1)}
              </p>
              {isBye ? (
                <p className="text-xs italic text-muted-foreground">
                  Автопроход
                </p>
              ) : (
                <p className={nameClass(fight.participant2)}>
                  {fighterShortName(fight.participant2)}
                </p>
              )}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            {columns.status ? (
              <span
                className={cn(
                  "inline-flex items-center justify-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium text-white",
                  getFightStatusColor(fight.status),
                )}
              >
                {getFightStatusLabel(fight.status)}
              </span>
            ) : null}
            {started ? (
              <span className="text-sm font-semibold tabular-nums">
                {fight.participant1Score ?? 0}:{fight.participant2Score ?? 0}
              </span>
            ) : null}
          </div>
        </div>

        {isCompleted && outcome?.method ? (
          <p className="truncate text-xs text-muted-foreground">
            {outcome.method}
          </p>
        ) : null}

        {canFight ? (
          isCompleted ? (
            <Button asChild size="sm" variant="ghost" className="h-8 w-full text-muted-foreground">
              <Link href={`/admin/${eventId}/fights/${fight.id}`}>
                Просмотр
              </Link>
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline" className="h-8 w-full">
              <Link href={`/admin/${eventId}/fights/${fight.id}`}>
                Открыть
              </Link>
            </Button>
          )
        ) : null}
      </CardContent>
    </Card>
  );
}

/** One compact row with optional columns from display prefs. */
export function FightRow({
  fight,
  eventId,
  canOpenDesk,
  columns,
}: {
  fight: FightDto;
  eventId: string;
  canOpenDesk: boolean;
  columns: FightsColumnVisibility;
}) {
  const started = hasStarted(fight);
  const winnerId = fight.winner?.id;
  const isLive = fight.status === "IN_PROGRESS";
  // Бой без пары (bye) — участник проходит дальше автоматически, судить нечего.
  const isBye = fight.isBye && (!fight.participant1 || !fight.participant2);
  // Открывать можно только бои с определёнными участниками.
  const hasParticipants = Boolean(fight.participant1 && fight.participant2);
  const canFight = canOpenDesk && hasParticipants;
  const isCompleted = fight.status === "COMPLETED";
  const outcome = isCompleted ? getFightOutcomeDetails(fight) : null;

  const nameClass = (participant: FightDto["participant1"]) =>
    cn(
      "truncate font-medium",
      started &&
      (winnerId === participant?.id
        ? "font-semibold text-emerald-700 dark:text-emerald-300"
        : winnerId
          ? "text-muted-foreground"
          : "text-foreground"),
    );

  return (
    <TableRow
      className={cn(
        isLive && "bg-emerald-50/60 dark:bg-emerald-900/10",
        fight.isFinal && "bg-amber-50/50 dark:bg-amber-900/5",
      )}
    >
      {columns.round && (
        <TableCell className="w-24">
          {fight.isFinal ? (
            <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">
              Финал
            </span>
          ) : (
            <span className="text-sm font-medium">Р{fight.round}</span>
          )}
        </TableCell>
      )}
      {columns.mat && (
        <TableCell className="w-28 text-sm text-muted-foreground">
          {matShortLabel(fight)}
        </TableCell>
      )}
      {columns.category && (
        <TableCell className="max-w-[14rem] truncate text-sm text-muted-foreground">
          {categoryLabel(fight)}
        </TableCell>
      )}
      <TableCell className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
          <span
            className={nameClass(fight.participant1)}
            title={fighterName(fight.participant1)}
          >
            {fighterShortName(fight.participant1)}
          </span>
          {isBye ? (
            <>
              <span className="text-xs font-semibold text-muted-foreground">vs</span>
              <span className="text-sm italic text-muted-foreground">
                Автоматический проход
              </span>
            </>
          ) : (
            <>
              <span className="text-xs font-semibold text-muted-foreground">vs</span>
              <span
                className={nameClass(fight.participant2)}
                title={fighterName(fight.participant2)}
              >
                {fighterShortName(fight.participant2)}
              </span>
            </>
          )}
        </div>
      </TableCell>
      {columns.score && (
        <TableCell className="w-20 px-2 text-center">
          {started ? (
            <span className="inline-flex w-16 items-center justify-center gap-1 rounded-md bg-muted px-2 py-0.5 text-sm font-semibold tabular-nums">
              {fight.participant1Score ?? 0}
              <span className="text-muted-foreground">:</span>
              {fight.participant2Score ?? 0}
            </span>
          ) : (
            <span className="inline-flex w-16 items-center justify-center text-sm text-muted-foreground">
              —
            </span>
          )}
        </TableCell>
      )}
      {columns.outcome && (
        <TableCell className="w-36 max-w-[10rem] truncate px-2 text-sm text-muted-foreground">
          {outcome?.method ?? "—"}
        </TableCell>
      )}
      {columns.reason && (
        <TableCell
          className="min-w-[8rem] max-w-[14rem] truncate px-2 text-sm text-muted-foreground"
          title={outcome?.reason ?? undefined}
        >
          {outcome?.reason ?? "—"}
        </TableCell>
      )}
      {columns.judge && (
        <TableCell
          className="w-36 max-w-[10rem] truncate px-2 text-sm text-muted-foreground"
          title={formatFightJudgeName(fight.judge) ?? undefined}
        >
          {formatFightJudgeName(fight.judge) ?? "—"}
        </TableCell>
      )}
      {columns.status && (
        <TableCell className="w-36 px-2">
          <span
            className={cn(
              "inline-flex w-28 items-center justify-center whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium text-white",
              getFightStatusColor(fight.status),
            )}
          >
            {getFightStatusLabel(fight.status)}
          </span>
        </TableCell>
      )}
      <TableCell className="w-28 text-right">
        {canFight ? (
          isCompleted ? (
            <Button asChild size="sm" variant="ghost" className="text-muted-foreground">
              <Link href={`/admin/${eventId}/fights/${fight.id}`}>
                Просмотр
              </Link>
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link href={`/admin/${eventId}/fights/${fight.id}`}>
                Открыть
              </Link>
            </Button>
          )
        ) : null}
      </TableCell>
    </TableRow>
  );
}
