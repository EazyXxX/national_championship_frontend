"use client";

import { useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { isSameDay } from "date-fns";
import {
  Activity,
  BarChart3,
  Layers,
  Scale,
  Swords,
  Timer,
  Users,
} from "lucide-react";

import { useEvent, useEventRegistrations } from "@/entities/event";
import {
  useBracketsByEvent,
  useEventFights,
  useMatsByEvent,
  competitionStatsFromBrackets,
  isActionableFight,
  type BracketDto,
} from "@/entities/bracket";
import {
  useCompetitionRegistrations,
  isSamePersonAsCompetitionReg,
  genderShort,
} from "@/entities/participant";
import { canAccessEventAdmin, useMe } from "@/entities/user";
import { queryKeys } from "@/shared/lib/query";
import { BackToStagesLink } from "@/features/back-to-stages";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Loader } from "@/shared/ui/loader";
import { StatCard, StatGrid } from "@/shared/ui/stat-card";
import { AdminBoardSkeleton } from "@/shared/ui/admin-board-skeleton";
import { BoardError } from "@/shared/ui/board-error";

/** Период автообновления дэшборда, мс. */
const STATS_POLL_MS = 30_000;

/** Порог «опоздание от расписания». */
const LATE_START_THRESHOLD_MS = 10 * 60 * 1000;

type FightLike = {
  status: string;
  scheduledTime?: string | null;
  actualStartTime?: string | null;
  actualEndTime?: string | null;
  totalPausedDuration?: number | null;
  isBye?: boolean;
  participant1?: { id?: string } | null;
  participant2?: { id?: string } | null;
};

type CategoryStat = {
  key: string;
  label: string;
  total: number;
  completed: number;
  live: number;
  percent: number;
  winner: string | null;
};

/** «12:40» или «1:02:05» для боёв дольше часа. */
function formatDuration(totalSeconds: number | null): string {
  if (totalSeconds === null) return "—";
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function EventStatsBoard() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id as string;

  const { me, loading: meLoading } = useMe();
  const { data: event, loading: eventLoading } = useEvent(eventId);
  const {
    data: eventRegistrations,
    error: eventRegsError,
    refetch: refetchEventRegs,
  } = useEventRegistrations(eventId);
  const {
    data: competitionRegistrations,
    error: compRegsError,
    refetch: refetchCompRegs,
  } = useCompetitionRegistrations(eventId);
  const {
    data: mats,
    error: matsError,
    refetch: refetchMats,
  } = useMatsByEvent(eventId);
  const {
    data: fights,
    error: fightsError,
    refetch: refetchFights,
  } = useEventFights(eventId, undefined, {
    enabled: Boolean(eventId),
  });
  const {
    data: brackets,
    loading: bracketsLoading,
    error: bracketsError,
    refetch: refetchBrackets,
  } = useBracketsByEvent(eventId, {
    enabled: Boolean(eventId),
    refetchInterval: STATS_POLL_MS,
  });

  const isAuth = Boolean(me);
  const canAccess = canAccessEventAdmin(me, event);

  useEffect(() => {
    if (meLoading || eventLoading) return;
    if (!isAuth || !canAccess) {
      router.push("/");
    }
  }, [meLoading, eventLoading, isAuth, canAccess, router]);

  // Автообновление боёв/ковров/заявок: refetchInterval в хуках ниже.
  // Здесь остаётся только мягкая перечитка всех рёбровых сущностей по таймеру,
  // потому что часть запросов активна лишь на этом экране.
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!eventId || !canAccess) return;
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      void queryClient.invalidateQueries({ queryKey: queryKeys.fights.all });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.mats.byEvent(eventId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.eventRegistrations.byEvent(eventId),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.competitionRegistrations.byEvent(eventId),
      });
    };
    const timer = setInterval(refresh, STATS_POLL_MS);
    return () => clearInterval(timer);
  }, [eventId, canAccess, queryClient]);

  const bracketList: BracketDto[] = useMemo(() => brackets ?? [], [brackets]);

  // Единый источник прогресса — турнирные сетки (в них есть статусы, маты,
  // время). Для метрик длительности берём бои (там actualStart/End).
  const summary = useMemo(
    () => competitionStatsFromBrackets(bracketList),
    [bracketList],
  );

  const statusBreakdown = useMemo(() => {
    let scheduled = 0;
    let live = 0;
    let paused = 0;
    let completed = 0;
    let cancelled = 0;
    for (const bracket of bracketList) {
      for (const fight of bracket.fights) {
        if (!isActionableFight(fight)) continue;
        switch (fight.status) {
          case "SCHEDULED":
            scheduled += 1;
            break;
          case "IN_PROGRESS":
            live += 1;
            break;
          case "PAUSED":
            paused += 1;
            break;
          case "COMPLETED":
            completed += 1;
            break;
          case "CANCELLED":
            cancelled += 1;
            break;
        }
      }
    }
    return { scheduled, live, paused, completed, cancelled };
  }, [bracketList]);

  const categories = useMemo((): CategoryStat[] => {
    return bracketList
      .map((bracket) => {
        const wc = bracket.weightCategory;
        const actionable = bracket.fights.filter(isActionableFight);
        const completed = actionable.filter(
          (f) => f.status === "COMPLETED",
        ).length;
        const live = actionable.filter(
          (f) => f.status === "IN_PROGRESS" || f.status === "PAUSED",
        ).length;
        const finalFight =
          bracket.fights.find((f) => f.isFinal) ??
          [...bracket.fights].sort((a, b) => b.round - a.round)[0];
        const winner = finalFight?.winner;
        return {
          key: bracket.id,
          label: `${wc.discipline.displayName} · ${wc.ageGroup.name} · ${wc.label} кг · ${genderShort(wc.gender)}`,
          total: actionable.length,
          completed,
          live,
          percent:
            actionable.length > 0
              ? Math.round((completed / actionable.length) * 100)
              : 0,
          winner: winner
            ? [winner.lastName, winner.firstName].filter(Boolean).join(" ")
            : null,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label, "ru"));
  }, [bracketList]);

  const matStats = useMemo(() => {
    const byMat = new Map<
      string,
      { name: string; total: number; completed: number; live: number }
    >();
    for (const bracket of bracketList) {
      for (const fight of bracket.fights) {
        const mat = fight.mat;
        if (!mat?.id) continue;
        if (!isActionableFight(fight)) continue;
        const row = byMat.get(mat.id) ?? {
          name: mat.name,
          total: 0,
          completed: 0,
          live: 0,
        };
        row.total += 1;
        if (fight.status === "COMPLETED") row.completed += 1;
        if (fight.status === "IN_PROGRESS" || fight.status === "PAUSED") {
          row.live += 1;
        }
      }
    }
    return [...byMat.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "ru"),
    );
  }, [bracketList]);

  const timeStats = useMemo(() => {
    const today = new Date();
    const fightList = (fights ?? []) as FightLike[];
    let completedWithDuration = 0;
    let totalDurationSeconds = 0;
    let lateStarts = 0;
    let todayScheduled = 0;

    for (const fight of fightList) {
      if (!isActionableFight(fight)) continue;
      if (fight.scheduledTime) {
        const scheduled = new Date(fight.scheduledTime).getTime();
        if (isSameDay(new Date(scheduled), today)) todayScheduled += 1;
        if (fight.actualStartTime) {
          const delayMs = new Date(fight.actualStartTime).getTime() - scheduled;
          if (delayMs > LATE_START_THRESHOLD_MS) lateStarts += 1;
        }
      }
      if (
        fight.status === "COMPLETED" &&
        fight.actualStartTime &&
        fight.actualEndTime
      ) {
        const durationMs =
          new Date(fight.actualEndTime).getTime() -
          new Date(fight.actualStartTime).getTime() -
          (fight.totalPausedDuration ?? 0) * 1000;
        if (durationMs > 0) {
          totalDurationSeconds += durationMs / 1000;
          completedWithDuration += 1;
        }
      }
    }

    const avg =
      completedWithDuration > 0
        ? Math.round(totalDurationSeconds / completedWithDuration)
        : null;
    return {
      avgLabel: formatDuration(avg),
      lateStarts,
      todayScheduled,
    };
  }, [fights]);

  /**
   * Спортсмены, добавленные на взвешивании «с места»: событийной регистрации
   * у них нет, но в сетках они участвуют, поэтому учитываем их в «заявленных».
   */
  const onsiteCount = useMemo(
    () =>
      (competitionRegistrations ?? []).filter(
        (compReg) =>
          !(eventRegistrations ?? []).some((eventReg) =>
            isSamePersonAsCompetitionReg(eventReg, compReg),
          ),
      ).length,
    [competitionRegistrations, eventRegistrations],
  );

  if (meLoading || eventLoading || !isAuth || !canAccess) {
    return <AdminBoardSkeleton />;
  }

  // После гейта доступа: неавторизованному 403 админских запросов не показываем
  // — его тихо редиректит effect выше. Ошибки здесь — сеть/сбой у вошедшего
  // админа; без этой ветки дэшборд при сбое показал бы нули без объяснений.
  const statsError =
    bracketsError ??
    fightsError ??
    matsError ??
    eventRegsError ??
    compRegsError;
  if (statsError) {
    return (
      <BoardError
        error={statsError}
        fallback="Не удалось загрузить статистику."
        onRetry={async () => {
          await Promise.all([
            refetchBrackets(),
            refetchFights(),
            refetchMats(),
            refetchEventRegs(),
            refetchCompRegs(),
          ]);
        }}
      />
    );
  }

  const totalRegistrations = (eventRegistrations ?? []).length;
  const weighedCount = (competitionRegistrations ?? []).length;
  const totalDeclared = totalRegistrations + onsiteCount;
  const weighingPercent =
    totalDeclared > 0 ? Math.round((weighedCount / totalDeclared) * 100) : 0;

  return (
    <div>
      <div className="mb-1">
        <h1 className="text-2xl font-bold sm:text-3xl">Статистика</h1>
      </div>
      <BackToStagesLink eventId={eventId} />
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        Сводка по всему соревнованию: прогресс турнира, распределение боёв по
        статусам, загрузка ковров и готовность участников. Данные обновляются
        автоматически.
      </p>

      {/* Ключевые метрики соревнования */}
      <StatGrid
        className="mb-4 lg:grid-cols-6"
        items={[
          { label: "Сеток (категорий)", value: bracketList.length },
          {
            label: "Боёв пройдено",
            value: summary.completed,
            of: summary.total,
          },
          { label: "Идут сейчас", value: summary.live, tone: "live" },
          {
            label: "Завершено сеток",
            value: summary.finishedBrackets,
            of: bracketList.length,
            tone: "success",
          },
          {
            label: "Взвешено / заявлено",
            value: weighedCount,
            of: totalDeclared,
          },
          { label: "Ср. длительность боя", value: timeStats.avgLabel },
        ]}
      />

      {/* Общий прогресс турнира */}
      <Card className="mb-4 gap-3 py-4">
        <CardHeader className="px-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4 text-muted-foreground" aria-hidden />
            Прогресс соревнования
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <div className="flex items-center gap-3">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={summary.percent}
              className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <span
                className="block h-full rounded-full bg-emerald-500 transition-[width]"
                style={{ width: `${summary.percent}%` }}
              />
            </div>
            <span className="shrink-0 text-sm font-semibold tabular-nums">
              {summary.percent}%
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <StatusMetric
              label="Запланировано"
              value={statusBreakdown.scheduled}
            />
            <StatusMetric
              label="Идут / пауза"
              value={statusBreakdown.live + statusBreakdown.paused}
            />
            <StatusMetric label="Завершено" value={statusBreakdown.completed} />
            <StatusMetric label="Отменено" value={statusBreakdown.cancelled} />
          </div>
        </CardContent>
      </Card>

      {/* Оперативность проведения */}
      <Card className="mb-4 gap-3 py-4">
        <CardHeader className="px-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Timer className="h-4 w-4 text-muted-foreground" aria-hidden />
            Оперативность
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            <StatusMetric
              label="Ср. длительность боя"
              value={timeStats.avgLabel}
            />
            <StatusMetric
              label="Начаты с опозданием >10 мин"
              value={timeStats.lateStarts}
            />
            <StatusMetric
              label="Запланировано сегодня"
              value={timeStats.todayScheduled}
            />
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden />
            Длительность без пауз; опоздание — от времени по расписанию.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* По коврам */}
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Layers className="h-4 w-4 text-muted-foreground" aria-hidden />
              Загрузка ковров
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            {matStats.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {mats && mats.length > 0
                  ? "Бои по коврам ещё не распределены."
                  : "Ковры не назначены."}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {matStats.map((mat) => {
                  const percent =
                    mat.total > 0
                      ? Math.round((mat.completed / mat.total) * 100)
                      : 0;
                  return (
                    <li key={mat.name}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="min-w-0 truncate font-medium">
                          {mat.name}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {mat.completed}/{mat.total}
                          {mat.live > 0 ? (
                            <span className="ml-1.5 text-sky-700 dark:text-sky-300">
                              · идут: {mat.live}
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percent}
                        className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                      >
                        <span
                          className="block h-full rounded-full bg-emerald-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Участники */}
        <Card className="gap-3 py-4">
          <CardHeader className="px-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-muted-foreground" aria-hidden />
              Участники и взвешивание
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <div className="grid grid-cols-2 gap-2">
              <StatCard
                label="Заявлено"
                value={totalDeclared}
                className="bg-transparent px-0 py-0"
              />
              <StatCard
                label="Взвешено"
                value={weighedCount}
                className="bg-transparent px-0 py-0"
              />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={weighingPercent}
                className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
              >
                <span
                  className="block h-full rounded-full bg-sky-500"
                  style={{ width: `${weighingPercent}%` }}
                />
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {weighingPercent}%
              </span>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Взвешено {weighedCount} из {totalDeclared} заявленных
              {onsiteCount > 0 ? ` (добавлено на месте: ${onsiteCount})` : ""}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* По категориям */}
      <Card className="mt-4 gap-3 py-4">
        <CardHeader className="px-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Swords className="h-4 w-4 text-muted-foreground" aria-hidden />
            Прогресс по категориям
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4">
          {bracketsLoading && categories.length === 0 ? (
            <div className="flex justify-center py-6">
              <Loader size="md" label="Загрузка..." />
            </div>
          ) : categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Турнирные сетки ещё не сформированы.
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {categories.map((cat) => (
                <li
                  key={cat.key}
                  className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/${eventId}/brackets#bracket-${cat.key}`}
                      className="truncate text-sm font-medium text-[var(--main-blue)] underline-offset-2 hover:underline"
                      title={`Открыть сетку: ${cat.label}`}
                    >
                      {cat.label}
                    </Link>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={cat.percent}
                        className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-muted"
                      >
                        <span
                          className="block h-full rounded-full bg-emerald-500"
                          style={{ width: `${cat.percent}%` }}
                        />
                      </div>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {cat.completed}/{cat.total}
                      </span>
                    </div>
                  </div>
                  {cat.winner ? (
                    <span className="shrink-0 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      🥇 {cat.winner}
                    </span>
                  ) : cat.live > 0 ? (
                    <span className="shrink-0 text-xs font-medium text-sky-700 dark:text-sky-300">
                      идут: {cat.live}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <p className="mt-6 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Activity className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Обновляется автоматически каждые 30 секунд и при возврате на вкладку.
      </p>
    </div>
  );
}

function StatusMetric({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-md bg-muted/50 px-2.5 py-1.5">
      <p className="text-[11px] leading-none text-muted-foreground">{label}</p>
      <p className="mt-1 text-base font-semibold leading-none tabular-nums">
        {value}
      </p>
    </div>
  );
}
