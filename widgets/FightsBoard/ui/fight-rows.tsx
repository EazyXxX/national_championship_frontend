"use client";

import Link from "next/link";
import {
  getFightStatusColor,
  getFightStatusLabel,
  getFightOutcomeDetails,
  formatFightJudgeName,
  type FightDto,
} from "@/entities/bracket";
import { useRouter } from "next/navigation";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { TableCell, TableRow } from "@/shared/ui/table";
import { openFightDesk } from "@/features/open-fight";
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

/**
 * Размер и подписи кнопки действия — те же, что в карточках ковров, чтобы
 * судья/админ видел один и тот же орган управления на обоих экранах.
 */
const ACTION_BTN = "h-10 w-[5rem] shrink-0 px-2 text-xs font-medium";

/**
 * Карточка боя для телефона/планшета — десктоп остаётся на плотной таблице.
 * Показываем только то, что нужно по бою: участники со своими счетами, статус,
 * раунд, исход. Ковёр и категория — в заголовках групп (когда группировка
 * включена). Шеврона нет: действие — обычная кнопка «Открыть»/«Просмотр», как на
 * экране ковров.
 */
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
  const router = useRouter();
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
      // leading-tight вместо leading-snug: на две строки имён это 4 px, а
      // подвал с кнопкой всё равно задаёт карточке основную высоту.
      "truncate font-medium leading-tight",
      started &&
        (winnerId === participant?.id
          ? "font-semibold text-emerald-700 dark:text-emerald-300"
          : winnerId
            ? "text-muted-foreground"
            : "text-foreground"),
    );

  // Верхняя серая строка: раунд, а в режиме «Список» ещё ковёр и категория —
  // при группировке они и так в заголовках групп.
  const meta: string[] = [];
  if (columns.round) meta.push(fight.isFinal ? "Финал" : `Р${fight.round}`);
  if (columns.mat) meta.push(matShortLabel(fight));
  if (columns.category) meta.push(categoryLabel(fight));

  // Счёт показываем у каждого бойца, а не одной парой «10:4» сбоку: рядом с двумя
  // строками имён непонятно, чей счёт первый.
  const showScores = columns.score && started;
  const scoreClass = "w-8 shrink-0 text-right text-sm font-semibold tabular-nums";

  const outcomeLine =
    isCompleted && columns.outcome && outcome?.method ? outcome.method : null;
  const hasHeader = meta.length > 0 || columns.status || outcomeLine;

  return (
    <Card
      className={cn(
        "gap-0 py-0",
        // Живой бой помечаем полосой слева — тот же язык, что в карточках ковров.
        isLive &&
          "border-emerald-500/40 border-l-[3px] border-l-emerald-500 bg-emerald-50/60 dark:bg-emerald-900/10",
        fight.isFinal &&
          !isLive &&
          "border-amber-500/30 bg-amber-50/40 dark:bg-amber-900/5",
      )}
    >
      <CardContent className="px-3 py-2">
        {hasHeader ? (
          <div className="flex items-center gap-2">
            {meta.length > 0 ? (
              <p
                className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground"
                title={meta.join(" · ")}
              >
                {meta.join(" · ")}
              </p>
            ) : (
              <span className="min-w-0 flex-1" />
            )}
            {columns.status ? (
              <span
                className={cn(
                  "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium text-white",
                  getFightStatusColor(fight.status),
                )}
              >
                {getFightStatusLabel(fight.status)}
              </span>
            ) : null}
          </div>
        ) : null}

        <div>
          <p
            className={cn("flex items-baseline gap-2", nameClass(fight.participant1))}
            title={fighterName(fight.participant1)}
          >
            <span className="min-w-0 flex-1 truncate">
              {fighterShortName(fight.participant1)}
            </span>
            {showScores ? (
              <span className={scoreClass}>{fight.participant1Score ?? 0}</span>
            ) : null}
          </p>
          {isBye ? (
            <p className="text-xs italic text-muted-foreground">Автопроход</p>
          ) : (
            <p
              className={cn("flex items-baseline gap-2", nameClass(fight.participant2))}
              title={fighterName(fight.participant2)}
            >
              <span className="min-w-0 flex-1 truncate">
                {fighterShortName(fight.participant2)}
              </span>
              {showScores ? (
                <span className={scoreClass}>{fight.participant2Score ?? 0}</span>
              ) : null}
            </p>
          )}
        </div>

        {/* Подвал карточки: исход слева, действие справа — как в карточках
            ковров, где кнопка стоит под именами, а не сбоку от счёта. */}
        {outcomeLine || canFight ? (
          // Без верхнего отступа: строка 32 px и сама даёт воздух вокруг
          // подписи исхода, а отступ возвращал карточке лишние 4 px.
          <div className="flex items-center gap-2">
            {outcomeLine ? (
              <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                {outcomeLine}
              </p>
            ) : (
              <span className="min-w-0 flex-1" />
            )}
            {canFight ? (
              <Button
                type="button"
                variant={isCompleted ? "ghost" : "outline"}
                size="sm"
                className={cn(ACTION_BTN, isCompleted && "text-muted-foreground")}
                title={`${isCompleted ? "Просмотр" : "Открыть"}: ${fighterName(fight.participant1)} — ${fighterName(fight.participant2)}`}
                // Бой открывается сразу оверлеем во весь экран: раскладка
                // помечается полноэкранной ещё до перерисовки, а нативный
                // фуллскрин — по тапу, пока жест «горячий» (см. openFightDesk).
                onClick={() => openFightDesk(router, eventId, fight.id)}
              >
                {isCompleted ? "Просмотр" : "Открыть"}
              </Button>
            ) : null}
          </div>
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
        "group",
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
      {/* Колонка действия липнет к правому краю таблицы (sticky right-0), чтобы
          кнопка «Открыть»/«Просмотр» не уезжала за край при горизонтальной
          прокрутке. Подложка непрозрачная — иначе сквозь ячейку просвечивала бы
          ушедшая под неё часть таблицы; тон живой/финальной строки и подсветку
          наведения повторяем оверлеем поверх фона, а кнопка остаётся сверху. */}
      <TableCell className="sticky right-0 z-10 truncate bg-background text-right">
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0",
            isLive && "bg-emerald-50/60 dark:bg-emerald-900/10",
            fight.isFinal && "bg-amber-50/50 dark:bg-amber-900/5",
            "group-hover:bg-muted/50",
          )}
        />
        {canFight ? (
          isCompleted ? (
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="relative text-muted-foreground"
            >
              <Link href={`/admin/${eventId}/fights/${fight.id}`}>
                Просмотр
              </Link>
            </Button>
          ) : (
            <Button asChild size="sm" variant="outline" className="relative">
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
