"use client";

import { useEffect } from "react";
import Link from "next/link";

import { AdminBoardSkeleton } from "@/shared/ui/admin-board-skeleton";
import { BoardError } from "@/shared/ui/board-error";
import {
  hideNavigationVeil,
  holdNavigationVeil,
  releaseNavigationVeil,
} from "@/shared/ui/navigation-veil";
import { cn } from "@/shared/lib/utils";
import { Lock } from "lucide-react";
import { eventLockHeadline } from "@/entities/event";
import { BackToStagesLink } from "@/features/back-to-stages";
import { StatsLink } from "@/features/stats-link";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { STATUS_FILTERS, useFightsBoard } from "../model/use-fights-board";
import {
  DisplaySettings,
  GroupByControl,
  MobileViewSheet,
} from "./DisplaySettings";
import { FightMobileCard, FightRow } from "./fight-rows";
import { GroupMobileSection, GroupSection } from "./group-sections";

export default function FightsBoard() {
  const {
    eventId,
    prefs,
    setGroupBy,
    setColumnVisible,
    reset,
    canOpenDesk,
    /** Состояние события: подписи блокировок. */
    lock,
    loading,
    ready,
    error,
    statusFilter,
    setStatusFilter,
    statusCounts,
    rows,
    groups,
    columns,
    colSpan,
    refetch,
  } = useFightsBoard();

  // Экран готов показать контент — снять переходную шторку (если была:
  // см. openFightDesk/closeDesk). Пока грузимся — держим (hold): скелетон
  // не мелькает под шторкой.
  useEffect(() => {
    if (!loading && ready) {
      hideNavigationVeil();
      return;
    }
    holdNavigationVeil();
    return () => releaseNavigationVeil();
  }, [loading, ready]);

  if (loading) {
    return <AdminBoardSkeleton />;
  }

  if (!ready) return null;

  if (error) {
    return (
      <BoardError
        error={error}
        fallback="Не удалось загрузить бои."
        onRetry={refetch}
      />
    );
  }

  const activeFilterLabel =
    STATUS_FILTERS.find((filter) => filter.value === statusFilter)?.label ?? "";

  // «В выбранном статусе боёв нет» — правда только когда бои в целом есть
  // (чипы показывают счётчики). Если сеток не сформировано совсем, все счётчики
  // нулевые, и надпись про «другие статусы» была бы ложью.
  const showFilteredEmpty = statusCounts.ALL > 0 && statusFilter !== "ALL";

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">Бои</h1>
        <BackToStagesLink eventId={eventId} />
        <p className="mt-2 text-sm text-muted-foreground">
          Обзор всех боёв: статусы, счета и участники обновляются по ходу
          соревнования. Судить — в разделе{" "}
          <Link
            href={`/admin/${eventId}/mats`}
            className="text-[var(--main-blue)] underline-offset-2 hover:underline"
          >
            «Ковры»
          </Link>
          .
        </p>
        {lock.resultsLocked ? (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{eventLockHeadline(lock)} — бои только для просмотра.</span>
          </p>
        ) : !lock.started ? (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Соревнование ещё не начато — вести бои нельзя.</span>
          </p>
        ) : null}
        <StatsLink eventId={eventId} />
      </div>
      {/* Тулбар — две явные строки с планшета и выше: фильтры статусов, под ними
          группировка и настройки колонок. В одну строку они не помещаются: чипы
          занимают 507px, блок «Группировка + Отображение» — 452px (итого 967px с
          зазором), а основная колонка админки ограничена 960px (max-w-7xl минус
          сайдбар 16rem и отступы) и сжимается до ~640px на окне 1024px. Поэтому
          строки фиксированные, а не расчёт на перенос flex-wrap: иначе правый блок
          уезжал на вторую строку и прижимался к её правому краю — висел в воздухе с
          пустотой слева. Вторая строка растянута по ширине таблицы: группировка идёт
          от левого края (как и чипы), а «Отображение» — от правого, чтобы тулбар не
          обрывался на середине. */}
      <div className="mb-3 flex flex-col gap-1.5 md:gap-2">
        {/* Статусы: переносим чипы, а не прокручиваем вбок. В прокрутке статус
            «Завершены» уезжал за край экрана телефона — именно он чаще всего и
            нужен; в одну строку все пять чипов с подписями не помещаются. */}
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter.value;
            const count = statusCounts[filter.value] ?? 0;
            return (
              <Button
                key={filter.value}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                onClick={() => setStatusFilter(filter.value)}
                className="h-10 shrink-0 gap-1.5 px-3 sm:h-8"
              >
                {filter.label}
                <span
                  className={cn(
                    "text-xs font-normal tabular-nums",
                    active
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground",
                    !active && count === 0 && "opacity-45",
                  )}
                >
                  {count}
                </span>
              </Button>
            );
          })}
          {/* Кнопка «Вид» — в одной строке с чипами, только на телефоне: открывает
              шторку с группировкой и колонками. С планшета скрыта — там вторая
              строка тулбара. */}
          <MobileViewSheet
            prefs={prefs}
            onGroupByChange={setGroupBy}
            onColumnChange={setColumnVisible}
            onReset={reset}
            className="md:hidden"
          />
        </div>
        {/* Группировка и «Отображение» — с планшета и выше: тот же порог, что у
            телефонной шторки «Вид» (767px), чтобы настройки не пропадали. */}
        <div className="hidden w-full items-center justify-between gap-2 md:flex">
          <GroupByControl value={prefs.groupBy} onChange={setGroupBy} />
          <DisplaySettings
            prefs={prefs}
            onColumnChange={setColumnVisible}
            onReset={reset}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-6">
            {/* Пустой результат фильтра и отсутствие боёв — разные вещи: сетки
                уже есть, просто все бои в другом статусе. */}
            <p className="text-center text-muted-foreground">
              {showFilteredEmpty
                ? `Боёв со статусом «${activeFilterLabel}» нет — они есть в других статусах.`
                : "Боёв пока нет. Сначала сформируйте сетки."}
            </p>
            {showFilteredEmpty ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setStatusFilter("ALL")}
              >
                Показать все бои
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Группы разделены заметным зазором: заголовок группы — разделитель
              с линией, и соседние группы не должны сливаться в один список. */}
          <div className="space-y-4 lg:hidden">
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
            {/* Шапка поднята до z-20: колонка действия липнет к правому краю
                (sticky right-0) с z-10 и при вертикальной прокрутке должна
                уходить под шапку, а не поверх неё. */}
            <Table>
              <TableHeader className="sticky top-0 z-20 bg-background">
                <TableRow>
                  {columns.round && (
                    <TableHead className="w-24">Раунд</TableHead>
                  )}
                  {columns.mat && <TableHead className="w-28">Ковёр</TableHead>}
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
                  {/* Непрозрачный фон обязателен: без него при прокрутке
                      вбок сквозь липкую ячейку просвечивала бы шапка соседней
                      колонки. */}
                  <TableHead className="sticky right-0 z-10 w-28 bg-background text-right">
                    {" "}
                  </TableHead>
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
