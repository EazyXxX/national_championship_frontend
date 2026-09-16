"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  updateEventRegistration,
  useEvent,
  useEventRegistrations,
} from "@/entities/event";
import { useCompetitionRegistrations } from "@/entities/participant";
import { canAccessEventAdmin, useMe } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { cn } from "@/shared/lib/utils";
import { AdminBoardSkeleton } from "@/shared/ui/admin-board-skeleton";
import { BackToStagesLink } from "@/features/back-to-stages";
import { StatsLink } from "@/features/stats-link";
import { notify } from "@/shared/ui/notify";
import { Card, CardContent } from "@/shared/ui/card";
import { SearchInput } from "@/shared/ui/search-input";
import { Lock } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

export default function EventParticipants() {
  const params = useParams();
  const router = useRouter();
  const eventId = (params?.id as string) || "";
  const { me, loading: meLoading } = useMe();
  const { data: event, loading: eventLoading } = useEvent(eventId);
  const [savingPaidId, setSavingPaidId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const canAccess = canAccessEventAdmin(me, event);

  useEffect(() => {
    if (meLoading || eventLoading) return;
    if (!me || !canAccess) {
      router.push("/");
    }
  }, [meLoading, eventLoading, me, canAccess, router]);

  const { data: registrations, loading: regsLoading, refetch } =
    useEventRegistrations(eventId);
  const { data: weighIns, loading: weighLoading } =
    useCompetitionRegistrations(eventId);

  const weighedEmails = useMemo(() => {
    const emails = new Set<string>();
    for (const row of weighIns ?? []) {
      const email = row.participant.email?.trim().toLowerCase();
      if (email) emails.add(email);
    }
    return emails;
  }, [weighIns]);

  const rows = useMemo(() => {
    return [...(registrations ?? [])].sort((a, b) =>
      (a.user.name || a.user.email).localeCompare(
        b.user.name || b.user.email,
        "ru",
      ),
    );
  }, [registrations]);

  const filteredRows = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return rows;
    return rows.filter((row) => {
      const name = (row.user.name || "").toLowerCase();
      const email = (row.user.email || "").toLowerCase();
      const organization = (row.user.organization || "").toLowerCase();
      return (
        name.includes(query) ||
        email.includes(query) ||
        organization.includes(query)
      );
    });
  }, [rows, searchQuery]);

  if (meLoading || eventLoading || regsLoading || weighLoading) {
    return <AdminBoardSkeleton />;
  }

  if (!me || !canAccess) return null;

  const paymentLocked = Boolean(
    event?.startedAt || event?.isOver || event?.cancelledAt,
  );

  const handleSetPaid = async (registrationId: string, nextPaid: boolean) => {
    if (paymentLocked) return;
    setSavingPaidId(registrationId);
    try {
      await updateEventRegistration(registrationId, { isPaid: nextPaid }, eventId);
      notify.success(nextPaid ? "Оплата отмечена" : "Отметка об оплате снята");
      await refetch();
    } catch (error) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : "Не удалось обновить статус оплаты",
      );
    } finally {
      setSavingPaidId(null);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">Участники</h1>
        <BackToStagesLink eventId={eventId} />
        <p className="mt-2 text-sm text-muted-foreground">
          Оплату можно изменить в столбце «Оплата». Взвешивание отмечается на
          этапе взвешивания.
        </p>
        {paymentLocked ? (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Соревнование уже начато — данные участников менять нельзя.
            </span>
          </p>
        ) : null}
        <StatsLink eventId={eventId} />
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              На это событие ещё никто не зарегистрировался.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <SearchInput
            placeholder="Поиск по имени, email, организации..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            wrapperClassName="mb-4"
          />
          {filteredRows.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              Не найдено участников по запросу «{searchQuery}»
            </p>
          ) : (
            <>
              {/* Карточки — только на телефоне: с планшета таблица
                  помещается (4 колонки), и она информативнее карточек. */}
              <ul className="grid gap-2.5 md:hidden">
                {filteredRows.map((row) => {
                  const weighed = weighedEmails.has(
                    row.user.email.trim().toLowerCase(),
                  );
                  const saving = savingPaidId === row.id;
                  return (
                    <li
                      key={row.id}
                      // На планшете имя слева, оплата справа: селект не
                      // растягивается на все ~700px карточки. На телефоне —
                      // колонкой, а взвешивание переехало в шапку к имени:
                      // внизу оно терялось после широкого селекта.
                      className="flex flex-col gap-2.5 rounded-lg border px-3 py-2.5 md:flex-row md:items-center md:gap-3"
                    >
                      <div className="min-w-0 md:flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="min-w-0 truncate font-medium">
                            {row.user.name || "Без имени"}
                          </p>
                          {/* Взвешивание — у имени, а не под селектом: на
                              телефоне подпись справа от имени читается,
                              а внизу карточки — нет. */}
                          <span
                            className={cn(
                              "shrink-0 text-xs md:hidden",
                              weighed
                                ? "font-medium text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground",
                            )}
                          >
                            {weighed ? "Взвешен" : "Не взвешен"}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {row.user.email}
                        </p>
                        {row.user.organization ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {row.user.organization}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 md:w-52 md:shrink-0">
                        <Select
                          value={row.isPaid ? "paid" : "unpaid"}
                          disabled={saving || paymentLocked}
                          onValueChange={(value) =>
                            void handleSetPaid(row.id, value === "paid")
                          }
                        >
                          <SelectTrigger
                            size="sm"
                            className={
                              row.isPaid
                                ? "min-w-0 flex-1 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                                : "min-w-0 flex-1 border-amber-500/30 text-amber-700 dark:text-amber-300"
                            }
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="unpaid">Не оплачено</SelectItem>
                            <SelectItem value="paid">Оплачено</SelectItem>
                          </SelectContent>
                        </Select>
                        {/* На планшете подпись возвращается к селекту: справа
                            от имени место занимает широкая колонка карточек. */}
                        <span
                          className={cn(
                            "hidden shrink-0 text-xs md:inline",
                            weighed
                              ? "font-medium text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground",
                          )}
                        >
                          {weighed ? "Взвешен" : "Не взвешен"}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Участник</TableHead>
                      <TableHead>Организация</TableHead>
                      <TableHead>Оплата</TableHead>
                      <TableHead>Взвешивание</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRows.map((row) => {
                      const weighed = weighedEmails.has(
                        row.user.email.trim().toLowerCase(),
                      );
                      const saving = savingPaidId === row.id;
                      return (
                        <TableRow key={row.id}>
                          <TableCell>
                            <div className="font-medium">
                              {row.user.name || "Без имени"}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {row.user.email}
                            </div>
                          </TableCell>
                          <TableCell>
                            {row.user.organization || "—"}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={row.isPaid ? "paid" : "unpaid"}
                              disabled={saving || paymentLocked}
                              onValueChange={(value) =>
                                void handleSetPaid(row.id, value === "paid")
                              }
                            >
                              <SelectTrigger
                                size="sm"
                                className={
                                  row.isPaid
                                    ? "min-w-[9.5rem] border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                                    : "min-w-[9.5rem] border-amber-500/30 text-amber-700 dark:text-amber-300"
                                }
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="unpaid">
                                  Не оплачено
                                </SelectItem>
                                <SelectItem value="paid">Оплачено</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <span
                              className={
                                weighed
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-muted-foreground"
                              }
                            >
                              {weighed ? "Взвешен" : "Не взвешен"}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
