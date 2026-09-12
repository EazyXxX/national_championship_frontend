"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  getFightStatusColor,
  getFightStatusLabel,
  getFightOutcomeDetails,
  formatFightJudgeName,
  useEventFights,
  useJudgeEventAccess,
  type FightDto,
} from "@/entities/bracket";
import { useEvent } from "@/entities/event";
import { isPlatformAdmin } from "@/entities/user";
import { cn } from "@/shared/lib/utils";
import { Loader } from "@/shared/ui/loader";
import { BackToStagesLink } from "@/features/back-to-stages";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { ProgressIndicator } from "@/shared/ui/progress-indicator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  fightsTableColSpan,
  resolveVisibleColumns,
  type FightsColumnVisibility,
} from "../model/display-prefs";
import {
  buildFightGroups,
  categoryLabel,
  isReadyFight,
  matShortLabel,
  type FightGroupNode,
} from "../model/group-fights";
import { useFightsDisplay } from "../model/use-fights-display";
import { DisplaySettings } from "./DisplaySettings";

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

/** Status filter values. */
type StatusFilter = "ALL" | "SCHEDULED" | "LIVE" | "PAUSED" | "COMPLETED";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Все" },
  { value: "SCHEDULED", label: "Запланированы" },
  { value: "LIVE", label: "Идут" },
  { value: "PAUSED", label: "На паузе" },
  { value: "COMPLETED", label: "Завершены" },
];

/** True once the fight was actually started (so scores make sense). */
function hasStarted(fight: FightDto): boolean {
  return (
    fight.status === "IN_PROGRESS" ||
    fight.status === "PAUSED" ||
    fight.status === "COMPLETED"
  );
}

export default function FightsBoard() {
  const params = useParams();
  const router = useRouter();
  const eventId = (params?.id as string) || "";
  const access = useJudgeEventAccess(eventId);
  const { loading: eventLoading } = useEvent(eventId);
  const { prefs, setGroupBy, setColumnVisible, reset } = useFightsDisplay();

  // Fights overview is admin-only; judges go to mats.
  const canAccess = access.isAdmin;
  const canOpenDesk = isPlatformAdmin(access.me);

  useEffect(() => {
    if (access.loading || eventLoading) return;
    if (access.isJudgeOnly) {
      router.replace(eventId ? `/admin/${eventId}/mats` : "/admin");
      return;
    }
    if (!access.isAuth || !canAccess) {
      router.push("/");
    }
  }, [
    access.loading,
    access.isJudgeOnly,
    access.isAuth,
    eventLoading,
    eventId,
    canAccess,
    router,
  ]);

  const {
    data: fights,
    loading: fightsLoading,
    error,
  } = useEventFights(eventId, undefined, {
    enabled: Boolean(eventId) && !access.loading && canAccess,
  });

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const rows = useMemo(() => {
    const list = (fights ?? []).filter(isReadyFight);
    const filtered = list.filter((fight) => {
      switch (statusFilter) {
        case "SCHEDULED":
          return fight.status === "SCHEDULED";
        case "LIVE":
          return fight.status === "IN_PROGRESS";
        case "PAUSED":
          return fight.status === "PAUSED";
        case "COMPLETED":
          return fight.status === "COMPLETED";
        default:
          return true;
      }
    });
    return [...filtered].sort((a, b) => {
      const matA = a.mat?.number ?? 999;
      const matB = b.mat?.number ?? 999;
      if (matA !== matB) return matA - matB;
      if (a.round !== b.round) return a.round - b.round;
      return a.position - b.position;
    });
  }, [fights, statusFilter]);

  const groups = useMemo(
    () => buildFightGroups(rows, prefs.groupBy),
    [rows, prefs.groupBy],
  );

  const columns = useMemo(() => resolveVisibleColumns(prefs), [prefs]);
  const colSpan = fightsTableColSpan(columns);

  const stats = useMemo(() => {
    const list = (fights ?? []).filter(isReadyFight);
    return {
      total: list.length,
      completed: list.filter((fight) => fight.status === "COMPLETED").length,
      live: list.filter((fight) => fight.status === "IN_PROGRESS").length,
      paused: list.filter((fight) => fight.status === "PAUSED").length,
      scheduled: list.filter((fight) => fight.status === "SCHEDULED").length,
    };
  }, [fights]);

  if (access.loading || eventLoading || fightsLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  if (!access.me || !canAccess) return null;

  if (error) {
    return (
      <div className="rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-200">
        Ошибка при загрузке боёв: {error.message}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">Бои</h1>
        <BackToStagesLink eventId={eventId} />
        <p className="mt-2 text-sm text-muted-foreground">
          Обзор всех боёв: статусы, счета и участники обновляются по ходу
          соревнования. Судить — в{" "}
          <Link
            href={`/admin/${eventId}/mats`}
            className="text-[var(--main-blue)] underline-offset-2 hover:underline"
          >
            разделе «Ковры»
          </Link>
          .
        </p>
      </div>
      {/* Компактный ориентир: подробная статистика — на странице «Статистика». */}
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-card px-3 py-2.5 text-sm shadow-sm">
        <span className="text-muted-foreground">
          Всего: <span className="font-semibold text-foreground">{stats.total}</span>
        </span>
        <span className="text-muted-foreground">
          Идут:{' '}
          <span className="font-semibold text-sky-700 dark:text-sky-300">
            {stats.live}
          </span>
        </span>
        <span className="text-muted-foreground">
          На паузе:{' '}
          <span className="font-semibold text-foreground">{stats.paused}</span>
        </span>
        <span className="text-muted-foreground">
          Запланированы:{' '}
          <span className="font-semibold text-foreground">{stats.scheduled}</span>
        </span>
        <div className="min-w-[11rem] flex-1">
          <ProgressIndicator
            completed={stats.completed}
            total={stats.total}
            href={`/admin/${eventId}/stats`}
          />
        </div>
      </div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 sm:flex-wrap sm:overflow-visible">
          {STATUS_FILTERS.map((filter) => (
            <Button
              key={filter.value}
              type="button"
              size="sm"
              variant={statusFilter === filter.value ? "default" : "outline"}
              onClick={() => setStatusFilter(filter.value)}
              className="shrink-0"
            >
              {filter.label}
            </Button>
          ))}
        </div>
        <div className="sm:ml-auto">
          <DisplaySettings
            prefs={prefs}
            onGroupByChange={setGroupBy}
            onColumnChange={setColumnVisible}
            onReset={reset}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Боёв пока нет. Сначала сформируйте сетки.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2 lg:hidden">
            {prefs.groupBy === "none"
              ? rows.map((fight) => (
                  <FightMobileCard
                    key={fight.id}
                    fight={fight}
                    eventId={eventId}
                    canOpenDesk={canOpenDesk}
                    columns={columns}
                  />
                ))
              : groups.map((group) => (
                  <GroupMobileSection
                    key={group.key}
                    group={group}
                    eventId={eventId}
                    canOpenDesk={canOpenDesk}
                    columns={columns}
                  />
                ))}
          </div>
          <div className="hidden lg:block">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-background">
                <TableRow>
                  {columns.round && (
                    <TableHead className="w-24">Раунд</TableHead>
                  )}
                  {columns.mat && (
                    <TableHead className="w-28">Ковёр</TableHead>
                  )}
                  {columns.category && (
                    <TableHead className="min-w-[10rem]">Категория</TableHead>
                  )}
                  <TableHead>Бой</TableHead>
                  {columns.score && (
                    <TableHead className="w-20 text-center">Счёт</TableHead>
                  )}
                  {columns.outcome && (
                    <TableHead className="w-36">Результат</TableHead>
                  )}
                  {columns.reason && (
                    <TableHead className="min-w-[8rem]">Основание</TableHead>
                  )}
                  {columns.judge && (
                    <TableHead className="w-36">Судья</TableHead>
                  )}
                  {columns.status && (
                    <TableHead className="w-36">Статус</TableHead>
                  )}
                  <TableHead className="w-28 text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prefs.groupBy === "none"
                  ? rows.map((fight) => (
                      <FightRow
                        key={fight.id}
                        fight={fight}
                        eventId={eventId}
                        canOpenDesk={canOpenDesk}
                        columns={columns}
                      />
                    ))
                  : groups.map((group) => (
                      <GroupSection
                        key={group.key}
                        group={group}
                        level="primary"
                        eventId={eventId}
                        canOpenDesk={canOpenDesk}
                        columns={columns}
                        colSpan={colSpan}
                      />
                    ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}

function GroupSection({
  group,
  level,
  eventId,
  canOpenDesk,
  columns,
  colSpan,
}: {
  group: FightGroupNode;
  level: "primary" | "secondary";
  eventId: string;
  canOpenDesk: boolean;
  columns: FightsColumnVisibility;
  colSpan: number;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const liveCount = group.fights.filter((f) => f.status === "IN_PROGRESS").length;
  const isPrimary = level === "primary";
  const children = group.children;

  if (!isPrimary) {
    return (
      <>
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={colSpan} className="px-4 py-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {group.title}
            </span>
          </TableCell>
        </TableRow>
        {group.fights.map((fight) => (
          <FightRow
            key={fight.id}
            fight={fight}
            eventId={eventId}
            canOpenDesk={canOpenDesk}
            columns={columns}
          />
        ))}
      </>
    );
  }

  return (
    <>
      <TableRow
        className="cursor-pointer border-t-2 select-none hover:bg-muted/40"
        onClick={() => setCollapsed((v) => !v)}
        title={collapsed ? "Развернуть" : "Свернуть"}
      >
        <TableCell colSpan={colSpan} className="bg-muted/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <svg
              viewBox="0 0 24 24"
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform",
                collapsed && "-rotate-90",
              )}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
            <span className="flex-1 truncate text-sm font-semibold">{group.title}</span>
            {liveCount > 0 && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                идёт: {liveCount}
              </span>
            )}
            <span className="text-xs font-normal text-muted-foreground">
              боёв: {group.fights.length}
            </span>
          </div>
        </TableCell>
      </TableRow>
      {collapsed
        ? null
        : children && children.length > 0
          ? children.map((child) => (
              <GroupSection
                key={child.key}
                group={child}
                level="secondary"
                eventId={eventId}
                canOpenDesk={canOpenDesk}
                columns={columns}
                colSpan={colSpan}
              />
            ))
          : group.fights.map((fight) => (
              <FightRow
                key={fight.id}
                fight={fight}
                eventId={eventId}
                canOpenDesk={canOpenDesk}
                columns={columns}
              />
            ))}
    </>
  );
}

function GroupMobileSection({
  group,
  eventId,
  canOpenDesk,
  columns,
}: {
  group: FightGroupNode;
  eventId: string;
  canOpenDesk: boolean;
  columns: FightsColumnVisibility;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const liveCount = group.fights.filter((f) => f.status === "IN_PROGRESS").length;
  const children = group.children;

  return (
    <div className="space-y-2">
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-lg border bg-muted/60 px-3 py-2.5 text-left"
        onClick={() => setCollapsed((v) => !v)}
        aria-expanded={!collapsed}
      >
        <svg
          viewBox="0 0 24 24"
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform",
            collapsed && "-rotate-90",
          )}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
          {group.title}
        </span>
        {liveCount > 0 ? (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
            идёт: {liveCount}
          </span>
        ) : null}
        <span className="text-xs text-muted-foreground">
          боёв: {group.fights.length}
        </span>
      </button>
      {collapsed
        ? null
        : children && children.length > 0
          ? children.map((child) => (
              <div key={child.key} className="space-y-2 pl-1">
                <p className="px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {child.title}
                </p>
                {child.fights.map((fight) => (
                  <FightMobileCard
                    key={fight.id}
                    fight={fight}
                    eventId={eventId}
                    canOpenDesk={canOpenDesk}
                    columns={columns}
                  />
                ))}
              </div>
            ))
          : group.fights.map((fight) => (
              <FightMobileCard
                key={fight.id}
                fight={fight}
                eventId={eventId}
                canOpenDesk={canOpenDesk}
                columns={columns}
              />
            ))}
    </div>
  );
}

/** Card layout for phones/tablets — desktop keeps the dense table. */
function FightMobileCard({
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
function FightRow({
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
