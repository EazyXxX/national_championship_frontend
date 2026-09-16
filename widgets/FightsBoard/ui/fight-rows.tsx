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
import {
  categoryHeadline,
  categoryLabel,
  categorySubline,
  matShortLabel,
} from "../model/group-fights";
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
 *
 * Шапка — две строки: факты боя (раунд, ковёр, вес и пол), ниже дисциплина и
 * возраст. Статус — точка с подписью, а не залитая плашка: плашка в каждой
 * карточке перетягивала внимание с имён и счёта.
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

  // Шапка карточки — две строки разного назначения:
  // 1) раунд, ковёр, вес и пол — то, чем бои и категории отличаются друг от друга;
  // 2) дисциплина и возраст — общий для группы хвост категории.
  // Одной строкой всё это обрезалось, и от категории оставалось «… · Adults (18…».
  const metaFacts: string[] = [];
  if (columns.round) metaFacts.push(fight.isFinal ? "Финал" : `Р${fight.round}`);
  if (columns.mat) metaFacts.push(matShortLabel(fight));
  if (columns.category) {
    const headline = categoryHeadline(fight);
    if (headline !== "—") metaFacts.push(headline);
  }
  const metaSubline = columns.category ? categorySubline(fight) || null : null;

  // Счёт показываем у каждого бойца, а не одной парой «10:4» сбоку: рядом с двумя
  // строками имён непонятно, чей счёт первый.
  const showScores = columns.score && started;
  const scoreClass = "w-8 shrink-0 text-right text-sm font-semibold tabular-nums";

  const outcomeLine =
    isCompleted && columns.outcome && outcome?.method ? outcome.method : null;
  const hasHeader =
    metaFacts.length > 0 || metaSubline !== null || columns.status;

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
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              {metaFacts.length > 0 ? (
                <p
                  className="truncate text-[11px] leading-snug text-muted-foreground"
                  title={metaFacts.join(" · ")}
                >
                  {metaFacts.join(" · ")}
                </p>
              ) : null}
              {metaSubline ? (
                // Дисциплина и возраст переносятся, а не обрезаются: на 390px это
                // ещё одна строка, зато хвост категории читается целиком.
                <p
                  className="line-clamp-2 text-[11px] leading-snug text-muted-foreground"
                  title={metaSubline}
                >
                  {metaSubline}
                </p>
              ) : null}
            </div>
            {columns.status ? (
              /* Точка и подпись вместо плашки: залитый цветом бейдж в каждой
                 карточке перетягивал внимание с имён и счёта. Канон точки —
                 как в мобильной сетке (entities/bracket/ui/MobileBracket). */
              <span className="mt-0.5 flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <span
                  aria-hidden
                  className={cn(
                    "h-1.5 w-1.5 shrink-0 rounded-full",
                    getFightStatusColor(fight.status),
                  )}
                />
                {getFightStatusLabel(fight.status)}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Имена и счёт — как в десктопной таблице: имена слева, счёт —
            узкой колонкой на фиксированном расстоянии от левого края (2.5rem
            отступа от имён). Раньше имя растягивалось через flex-1 и счёт
            уезжал на другой конец блока — на планшете он «висел в воздухе»
            посередине карточки. */}
        <div
          className={cn(
            "grid items-baseline gap-x-3",
            showScores ? "grid-cols-[minmax(0,1fr)_2.5rem]" : "grid-cols-1",
          )}
        >
          <p
            className={cn("min-w-0 truncate", nameClass(fight.participant1))}
            title={fighterName(fight.participant1)}
          >
            {fighterShortName(fight.participant1)}
          </p>
          {showScores ? (
            <span className={scoreClass}>{fight.participant1Score ?? 0}</span>
          ) : null}
          {isBye ? (
            <p className="col-span-full text-xs italic text-muted-foreground">
              Автопроход
            </p>
          ) : (
            <>
              <p
                className={cn("min-w-0 truncate", nameClass(fight.participant2))}
                title={fighterName(fight.participant2)}
              >
                {fighterShortName(fight.participant2)}
              </p>
              {showScores ? (
                <span className={scoreClass}>{fight.participant2Score ?? 0}</span>
              ) : null}
            </>
          )}
        </div>

        {/* Подвал карточки: исход слева, действие справа — как в карточках
            ковров, где кнопка стоит под именами, а не сбоку от счёта. */}
        {outcomeLine || canFight ? (
          // Небольшой отступ сверху: имена и футер не должны сливаться в
          // единый блок, но и лишней высоты карточке добавлять не хотим.
          <div className="mt-1 flex items-center gap-2">
            {outcomeLine ? (
              <p
                className="min-w-0 flex-1 truncate text-xs text-muted-foreground"
                title={outcome?.reason || outcomeLine}
              >
                {outcomeLine}
              </p>
            ) : (
              <span className="min-w-0 flex-1" />
            )}
            {canFight ? (
              <Button
                type="button"
                // Рамка и у завершённого боя: «Просмотр» здесь — единственное
                // действие карточки (а завершены большинство), и призрачная
                // кнопка читалась как подпись, а не как орган управления.
                variant="outline"
                size="sm"
                className={cn(
                  ACTION_BTN,
                  isCompleted && "text-muted-foreground",
                )}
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
              // Рамка и у «Просмотр»: завершённых боёв большинство, призрачная
              // кнопка читалась как подпись, а не как орган управления.
              variant="outline"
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
