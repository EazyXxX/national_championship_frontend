﻿﻿"use client";

import Link from "next/link";

import { Loader } from "@/shared/ui/loader";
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
import { DisplaySettings } from "./DisplaySettings";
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
    loading,
    ready,
    error,
    statusFilter,
    setStatusFilter,
    rows,
    groups,
    columns,
    colSpan,
  } = useFightsBoard();

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  if (!ready) return null;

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
        <StatsLink eventId={eventId} />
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
