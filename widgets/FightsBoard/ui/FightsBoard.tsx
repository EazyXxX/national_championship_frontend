"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  getFightStatusColor,
  getFightStatusLabel,
  useEventFights,
  type FightDto,
} from "@/entities/bracket";
import { useEvent } from "@/entities/event";
import { canAccessEventAdmin, isPlatformAdmin, useMe } from "@/entities/user";
import { Loader } from "@/shared/ui/loader";
import { BackToStagesLink } from "@/shared/ui/back-to-stages-link";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

function fighterName(
  participant: FightDto["participant1"],
): string {
  if (!participant) return "—";
  return `${participant.lastName} ${participant.firstName}`;
}

function categoryLabel(fight: FightDto): string {
  const wc = fight.bracket?.weightCategory;
  if (!wc) return "—";
  const discipline = wc.discipline?.displayName || wc.discipline?.name || "";
  const age = wc.ageGroup?.name || "";
  return [discipline, age, wc.label].filter(Boolean).join(" · ") || "—";
}

export default function FightsBoard() {
  const params = useParams();
  const router = useRouter();
  const eventId = (params?.id as string) || "";
  const { me, loading: meLoading } = useMe();
  const { data: event, loading: eventLoading } = useEvent(eventId);

  const canAccess =
    Boolean(me?.isJudge) || canAccessEventAdmin(me, event);
  const canOpenDesk = Boolean(me?.isJudge) || isPlatformAdmin(me);

  useEffect(() => {
    if (meLoading || eventLoading) return;
    if (!me || !canAccess) {
      router.push("/");
    }
  }, [meLoading, eventLoading, me, canAccess, router]);

  const {
    data: fights,
    loading: fightsLoading,
    error,
  } = useEventFights(eventId, undefined, {
    enabled: Boolean(eventId) && !meLoading && canAccess,
  });

  const rows = useMemo(() => {
    const list = fights ?? [];
    return [...list].sort((a, b) => {
      const matA = a.mat?.number ?? 999;
      const matB = b.mat?.number ?? 999;
      if (matA !== matB) return matA - matB;
      if (a.round !== b.round) return a.round - b.round;
      return a.position - b.position;
    });
  }, [fights]);

  const stats = useMemo(() => {
    const list = fights ?? [];
    return {
      total: list.length,
      completed: list.filter((fight) => fight.status === "COMPLETED").length,
      live: list.filter(
        (fight) =>
          fight.status === "IN_PROGRESS" || fight.status === "PAUSED",
      ).length,
      scheduled: list.filter((fight) => fight.status === "SCHEDULED").length,
    };
  }, [fights]);

  if (meLoading || eventLoading || fightsLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  if (!me || !canAccess) return null;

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
          Все бои соревнования. Судейство проходит на ковре.
        </p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard label="Всего" value={stats.total} />
        <StatCard label="Идут" value={stats.live} />
        <StatCard label="Запланированы" value={stats.scheduled} />
        <StatCard label="Завершены" value={stats.completed} />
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
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ковёр</TableHead>
              <TableHead>Категория</TableHead>
              <TableHead>Раунд</TableHead>
              <TableHead>Участники</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead className="text-right"> </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((fight) => (
              <TableRow key={fight.id}>
                <TableCell>
                  {fight.mat
                    ? `${fight.mat.name} (№${fight.mat.number ?? "—"})`
                    : "Не назначен"}
                </TableCell>
                <TableCell className="max-w-[16rem] truncate">
                  {categoryLabel(fight)}
                </TableCell>
                <TableCell>
                  {fight.round}
                  {fight.isFinal ? " · Финал" : ""}
                </TableCell>
                <TableCell>
                  {fighterName(fight.participant1)} vs{" "}
                  {fighterName(fight.participant2)}
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex rounded px-2 py-0.5 text-xs text-white ${getFightStatusColor(fight.status)}`}
                  >
                    {getFightStatusLabel(fight.status)}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  {canOpenDesk ? (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/admin/${eventId}/fights/${fight.id}`}>
                        Открыть
                      </Link>
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="gap-0 py-0">
      <CardContent className="px-3 py-2">
        <p className="text-[11px] leading-none text-muted-foreground">{label}</p>
        <p className="mt-1 text-lg font-semibold tabular-nums leading-none">{value}</p>
      </CardContent>
    </Card>
  );
}
