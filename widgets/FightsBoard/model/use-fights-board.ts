"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  compareFightsBySchedule,
  isLiveStatus,
  isRunningStatus,
  useEventFights,
  useJudgeEventAccess,
  type FightDto,
} from "@/entities/bracket";
import { useEventLocked } from "@/entities/event";
import { isPlatformAdmin } from "@/entities/user";
import { buildFightGroups, isReadyFight } from "./group-fights";
import { fightsTableColSpan, resolveVisibleColumns } from "./display-prefs";
import { useFightsDisplay } from "./use-fights-display";

/** Status filter values. */
export type StatusFilter =
  "ALL" | "SCHEDULED" | "LIVE" | "PAUSED" | "COMPLETED";

/** Status filter chips shown above the table. */
export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Все" },
  { value: "SCHEDULED", label: "Запланированы" },
  { value: "LIVE", label: "Идут" },
  { value: "PAUSED", label: "На паузе" },
  { value: "COMPLETED", label: "Завершены" },
];

/** True once the fight was actually started (so scores make sense). */
export function hasStarted(fight: FightDto): boolean {
  return isLiveStatus(fight.status) || fight.status === "COMPLETED";
}

/**
 * Фильтрация и сортировка боёв: по ковру, затем по назначенному времени,
 * раунду и позиции. Компаратор боёв — общий примитив очереди судьи, чтобы
 * порядок в таблице не расходился с порядком на ковре и на пульте.
 */
export function filterAndSortFights(
  fights: FightDto[],
  statusFilter: StatusFilter,
): FightDto[] {
  const list = fights.filter(isReadyFight);
  const filtered = list.filter((fight) => {
    switch (statusFilter) {
      case "SCHEDULED":
        return fight.status === "SCHEDULED";
      case "LIVE":
        return isRunningStatus(fight.status);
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
    return matA - matB || compareFightsBySchedule(a, b);
  });
}

/** Сколько боёв попадёт в каждый статусный фильтр (для подписей на чипах). */
export function countFightsByStatus(
  fights: FightDto[],
): Record<StatusFilter, number> {
  const counts: Record<StatusFilter, number> = {
    ALL: 0,
    SCHEDULED: 0,
    LIVE: 0,
    PAUSED: 0,
    COMPLETED: 0,
  };
  for (const fight of fights) {
    if (!isReadyFight(fight)) continue;
    counts.ALL += 1;
    if (fight.status === "SCHEDULED") counts.SCHEDULED += 1;
    else if (isRunningStatus(fight.status)) counts.LIVE += 1;
    else if (fight.status === "PAUSED") counts.PAUSED += 1;
    else if (fight.status === "COMPLETED") counts.COMPLETED += 1;
  }
  return counts;
}

/**
 * Корневая модель экрана «Бои»: доступ, загрузка боёв, фильтры отображения и
 * производные ряды/группы/колонки. UI-слой остаётся презентационным.
 */
export function useFightsBoard() {
  const params = useParams();
  const router = useRouter();
  const eventId = (params?.id as string) || "";
  const access = useJudgeEventAccess(eventId);
  // Одна подписка на событие: гейт загрузки и блокировки (не начато/завершено/
  // отменено/архив) — те же флаги, что на пульте и доске ковров.
  const { loading: eventLoading, lock } = useEventLocked(eventId);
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
    refetch,
  } = useEventFights(eventId, undefined, {
    enabled: Boolean(eventId) && !access.loading && canAccess,
    // Поллинг: решение/счёт судьи на FightDesk доезжает до админа
    // максимум за 10 секунд.
    refetchInterval:
      Boolean(eventId) && !access.loading && canAccess ? 10_000 : false,
  });

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const rows = useMemo(
    () => filterAndSortFights(fights ?? [], statusFilter),
    [fights, statusFilter],
  );

  const statusCounts = useMemo(
    () => countFightsByStatus(fights ?? []),
    [fights],
  );

  const groups = useMemo(
    () => buildFightGroups(rows, prefs.groupBy),
    [rows, prefs.groupBy],
  );

  const columns = useMemo(() => resolveVisibleColumns(prefs), [prefs]);
  const colSpan = fightsTableColSpan(columns);

  const loading = access.loading || eventLoading || fightsLoading;
  const ready = Boolean(access.me) && canAccess;

  return {
    eventId,
    prefs,
    setGroupBy,
    setColumnVisible,
    reset,
    canAccess,
    canOpenDesk,
    /** Состояние события: подписи блокировок и причины закрытия боёв. */
    lock,
    loading,
    ready,
    error,
    refetch,
    statusFilter,
    setStatusFilter,
    statusCounts,
    rows,
    groups,
    columns,
    colSpan,
  };
}
