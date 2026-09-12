"use client";

import { useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { Activity, BarChart3, Layers, Scale, Swords, Users } from "lucide-react";

import { useEvent, useEventRegistrations } from "@/entities/event";
import {
  getBracketsByEvent,
  useEventFights,
  useMatsByEvent,
  type BracketDto,
  type FightDto,
} from "@/entities/bracket";
import { useCompetitionRegistrations } from "@/entities/participant";
import { canAccessEventAdmin, useMe } from "@/entities/user";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import { BackToStagesLink } from "@/features/back-to-stages";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Loader } from "@/shared/ui/loader";
import { StatCard, StatGrid } from "@/shared/ui/stat-card";

function genderShort(gender: string): string {
  return gender === "MALE" ? "М" : gender === "FEMALE" ? "Ж" : gender;
}

/** Бой имеет смысл, если это не авто-проход без данных. */
function isActionable(fight: BracketFightLike): boolean {
  return !(fight.isBye && (!fight.participant1 || !fight.participant2));
}

type BracketFightLike = BracketDto["fights"][number];
type FightLike = Pick<FightDto, "status" | "participant1" | "participant2" | "isBye">;

type CategoryStat = {
  key: string;
  label: string;
  total: number;
  completed: number;
  live: number;
  percent: number;
  winner: string | null;
};

export function EventStatsBoard() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id as string;

  const { me, loading: meLoading } = useMe();
  const { data: event, loading: eventLoading } = useEvent(eventId);
  const { data: eventRegistrations } = useEventRegistrations(eventId);
  const { data: competitionRegistrations } =
    useCompetitionRegistrations(eventId);
  const { data: mats } = useMatsByEvent(eventId);
  const { data: fights } = useEventFights(eventId, undefined, {
    enabled: Boolean(eventId),
  });
  const { data: brackets, loading: bracketsLoading } = useAsyncResource(
    () => getBracketsByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) },
  );

  const isAuth = Boolean(me);
  const canAccess = canAccessEventAdmin(me, event);

  useEffect(() => {
    if (meLoading || eventLoading) return;
    if (!isAuth || !canAccess) {
      router.push("/");
    }
  }, [meLoading, eventLoading, isAuth, canAccess, router]);

  const bracketList: BracketDto[] = useMemo(() => brackets ?? [], [brackets]);

  const summary = useMemo(() => {
    const fightList = (fights ?? []) as FightLike[];
    const ready = fightList.filter((f) => !(f.isBye && (!f.participant1 || !f.participant2)));
    const completed = ready.filter((f) => f.status === "COMPLETED").length;
    const live = ready.filter(
      (f) => f.status === "IN_PROGRESS" || f.status === "PAUSED",
    ).length;
    const scheduled = ready.filter((f) => f.status === "SCHEDULED").length;
    const cancelled = ready.filter((f) => f.status === "CANCELLED").length;

    let bracketFights = 0;
    let bracketCompleted = 0;
    let finishedBrackets = 0;
    for (const bracket of bracketList) {
      const actionable = bracket.fights.filter(isActionable);
      const done = actionable.filter((f) => f.status === "COMPLETED").length;
      bracketFights += actionable.length;
      bracketCompleted += done;
      if (actionable.length > 0 && done === actionable.length) {
        finishedBrackets += 1;
      }
    }

    // Если бои по событию не отдаются — считаем по сеткам.
    const total = ready.length > 0 ? ready.length : bracketFights;
    const done = ready.length > 0 ? completed : bracketCompleted;

    return {
      fightsTotal: total,
      fightsCompleted: done,
      fightsLive: live,
      fightsScheduled: scheduled,
      fightsCancelled: cancelled,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
      brackets: bracketList.length,
      finishedBrackets,
    };
  }, [fights, bracketList]);

  const categories = useMemo((): CategoryStat[] => {
    return bracketList
      .map((bracket) => {
        const wc = bracket.weightCategory;
        const actionable = bracket.fights.filter(isActionable);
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
    const byMat = new Map<string, { name: string; total: number; completed: number; live: number }>();
    const fightList = (fights ?? []) as (FightLike & { mat: FightDto["mat"] })[];
    for (const fight of fightList) {
      const mat = fight.mat;
      if (!mat?.id) continue;
      const row =
        byMat.get(mat.id) ??
        { name: mat.name, total: 0, completed: 0, live: 0 };
      if (!(fight.isBye && (!fight.participant1 || !fight.participant2))) {
        row.total += 1;
        if (fight.status === "COMPLETED") row.completed += 1;
        if (fight.status === "IN_PROGRESS" || fight.status === "PAUSED") row.live += 1;
      }
      byMat.set(mat.id, row);
    }
    return [...byMat.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "ru"),
    );
  }, [fights]);

  if (meLoading || eventLoading || (!isAuth || !canAccess)) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  const totalRegistrations = (eventRegistrations ?? []).length;
  const weighedCount = (competitionRegistrations ?? []).length;

  return (
    <div>
      <div className="mb-1">
        <h1 className="text-2xl font-bold sm:text-3xl">Статистика</h1>
      </div>
      <BackToStagesLink eventId={eventId} />
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        Сводка по всему соревнованию: прогресс турнира, распределение боёв по
        статусам, загрузка ковров и готовность участников. Данные обновляются по
        ходу соревнования.
      </p>

      {/* Ключевые метрики соревнования */}
      <StatGrid
        className="mb-4 lg:grid-cols-5"
        items={[
          { label: "Сеток (категорий)", value: summary.brackets },
          {
            label: "Боёв пройдено",
            value: summary.fightsCompleted,
            of: summary.fightsTotal,
          },
          { label: "Идут сейчас", value: summary.fightsLive, tone: "live" },
          {
            label: "Завершено сеток",
            value: summary.finishedBrackets,
            of: summary.brackets,
            tone: "success",
          },
          {
            label: "Взвешено / заявлено",
            value: weighedCount,
            of: totalRegistrations,
          },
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
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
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
            <StatusMetric label="Запланировано" value={summary.fightsScheduled} />
            <StatusMetric label="Идут / пауза" value={summary.fightsLive} />
            <StatusMetric label="Завершено" value={summary.fightsCompleted} />
            <StatusMetric label="Отменено" value={summary.fightsCancelled} />
          </div>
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
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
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
                value={totalRegistrations}
                className="bg-transparent px-0 py-0"
              />
              <StatCard
                label="Взвешено"
                value={weighedCount}
                className="bg-transparent px-0 py-0"
              />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <span
                  className="block h-full rounded-full bg-sky-500"
                  style={{
                    width: `${
                      totalRegistrations > 0
                        ? Math.round((weighedCount / totalRegistrations) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums">
                {totalRegistrations > 0
                  ? Math.round((weighedCount / totalRegistrations) * 100)
                  : 0}
                %
              </span>
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden />
              Взвешено {weighedCount} из {totalRegistrations} заявленных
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
                    <p className="truncate text-sm font-medium" title={cat.label}>
                      {cat.label}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-muted">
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
        Обновляется автоматически по мере проведения боёв.
      </p>
    </div>
  );
}

function StatusMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md bg-muted/50 px-2.5 py-1.5">
      <p className="text-[11px] leading-none text-muted-foreground">{label}</p>
      <p className="mt-1 text-base font-semibold leading-none tabular-nums">
        {value}
      </p>
    </div>
  );
}
