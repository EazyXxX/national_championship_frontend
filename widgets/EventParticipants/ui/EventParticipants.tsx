"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  eventLockHeadline,
  eventStageLock,
  updateEventRegistration,
  useEvent,
  useEventRegistrations,
} from "@/entities/event";
import {
  isSamePersonAsCompetitionReg,
  updateCompetitionRegistration,
  useCompetitionRegistrations,
} from "@/entities/participant";
import { canAccessEventAdmin, useMe } from "@/entities/user";
import { notifyApiError } from "@/shared/api/notifyError";
import { BoardError } from "@/shared/ui/board-error";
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

type ParticipantRow = {
  key: string;
  /** "event" — зарегистрировался через сайт; "onsite" — добавлен на взвешивании. */
  kind: "event" | "onsite";
  name: string;
  email: string | null;
  organization: string | null;
  isPaid: boolean;
  weighed: boolean;
  /** Id записи, в которой хранится оплата: событийная регистрация или запись взвешивания. */
  paidId: string;
};

export default function EventParticipants() {
  const params = useParams();
  const router = useRouter();
  const eventId = (params?.id as string) || "";
  const { me, loading: meLoading } = useMe();
  const { data: event, loading: eventLoading } = useEvent(eventId);
  const lock = eventStageLock(event);
  const [savingPaidId, setSavingPaidId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  /** Фильтр по оплате: "all" — все, "unpaid" — только неоплаченные. */
  const [paymentFilter, setPaymentFilter] = useState<"all" | "unpaid" | "paid">(
    "all",
  );

  const canAccess = canAccessEventAdmin(me, event);

  useEffect(() => {
    if (meLoading || eventLoading) return;
    if (!me || !canAccess) {
      router.push("/");
    }
  }, [meLoading, eventLoading, me, canAccess, router]);

  const {
    data: registrations,
    loading: regsLoading,
    error: regsError,
    refetch,
  } = useEventRegistrations(eventId);
  const {
    data: weighIns,
    loading: weighLoading,
    error: weighError,
    refetch: refetchWeighIns,
  } = useCompetitionRegistrations(eventId);

  /**
   * Спортсмены, добавленные прямо на взвешивании («на месте»): событийной
   * регистрации у них нет, поэтому их нельзя найти в общем списке. Оплата
   * таких спортсменов хранится в записи взвешивания.
   */
  const onsiteWeighIns = useMemo(
    () =>
      (weighIns ?? []).filter(
        (compReg) =>
          !(registrations ?? []).some((eventReg) =>
            isSamePersonAsCompetitionReg(eventReg, compReg),
          ),
      ),
    [weighIns, registrations],
  );

  /** Общие строки таблицы: зарегистрированные через сайт + добавленные на месте. */
  const rows = useMemo<ParticipantRow[]>(() => {
    const eventRows: ParticipantRow[] = (registrations ?? [])
      .map((eventReg) => {
        const weighed = (weighIns ?? []).some((compReg) =>
          isSamePersonAsCompetitionReg(eventReg, compReg),
        );
        return {
          key: eventReg.id,
          kind: "event" as const,
          name: eventReg.user.name || "Без имени",
          email: eventReg.user.email || null,
          organization: eventReg.user.organization || null,
          isPaid: eventReg.isPaid,
          weighed,
          paidId: eventReg.id,
        };
      })
      .sort((a, b) =>
        (a.name || a.email || "").localeCompare(b.name || b.email || "", "ru"),
      );

    const onsiteRows: ParticipantRow[] = onsiteWeighIns.map((compReg) => ({
      key: `onsite:${compReg.id}`,
      kind: "onsite" as const,
      name:
        [
          compReg.participant.lastName,
          compReg.participant.firstName,
          compReg.participant.middleName,
        ]
          .filter(Boolean)
          .join(" ") || "Без имени",
      email: compReg.participant.email || null,
      organization: compReg.participant.organization || null,
      isPaid: compReg.isPaid,
      weighed: true,
      paidId: compReg.id,
    }));

    return [...eventRows, ...onsiteRows];
  }, [registrations, weighIns, onsiteWeighIns]);

  const filteredRows = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return rows.filter((row) => {
      if (paymentFilter === "unpaid" && row.isPaid) return false;
      if (paymentFilter === "paid" && !row.isPaid) return false;
      if (!query) return true;
      const name = row.name.toLowerCase();
      const email = (row.email || "").toLowerCase();
      const organization = (row.organization || "").toLowerCase();
      return (
        name.includes(query) ||
        email.includes(query) ||
        organization.includes(query)
      );
    });
  }, [rows, searchQuery, paymentFilter]);

  if (meLoading || eventLoading || regsLoading || weighLoading) {
    return <AdminBoardSkeleton />;
  }

  if (!me || !canAccess) return null;

  // После проверки доступа: 403 админских запросов неавторизованному не
  // показываем — его тихо редиректит effect выше. Ошибки здесь — сеть/сбой у
  // вошедшего админа, иначе таблица молча показалась бы пустой.
  const participantsError = regsError ?? weighError;
  if (participantsError) {
    return (
      <BoardError
        error={participantsError}
        fallback="Не удалось загрузить участников."
        onRetry={async () => {
          await Promise.all([refetch(), refetchWeighIns()]);
        }}
      />
    );
  }

  const paymentLocked = lock.paymentsLocked;

  /**
   * Одна причина блокировки на баннер и тосты — как на взвешивании:
   * клик по закрытой оплате доходит до модели и объясняется тостом.
   */
  const paymentLockedMessage = `${eventLockHeadline(lock)} — данные участников и оплата менять нельзя.`;

  const handleSetPaid = async (row: ParticipantRow, nextPaid: boolean) => {
    if (paymentLocked) {
      notify.error(paymentLockedMessage);
      return;
    }
    setSavingPaidId(row.paidId);
    try {
      if (row.kind === "event") {
        await updateEventRegistration(
          row.paidId,
          { isPaid: nextPaid },
          eventId,
        );
      } else {
        // У «сместных» спортсменов оплаты нет в событийной регистрации —
        // сохраняем её в записи взвешивания.
        await updateCompetitionRegistration(row.paidId, { isPaid: nextPaid });
      }
      notify.success(nextPaid ? "Оплата отмечена" : "Отметка об оплате снята");
      await refetch();
    } catch (error) {
      notifyApiError(error, "Не удалось обновить статус оплаты");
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
          этапе взвешивания. Спортсмены, добавленные на месте, помечены
          соответствующей меткой.
        </p>
        {paymentLocked ? (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{paymentLockedMessage}</span>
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
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <SearchInput
              placeholder="Поиск по имени, email, организации..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              wrapperClassName="min-w-0 flex-1"
            />
            <div
              role="tablist"
              aria-label="Фильтр по оплате"
              className="grid w-full grid-cols-3 gap-1.5 sm:inline-flex sm:w-auto"
            >
              {(
                [
                  { value: "all", label: "Все" },
                  { value: "unpaid", label: "Не оплачено" },
                  { value: "paid", label: "Оплаченo" },
                ] as const
              ).map((item) => {
                const active = paymentFilter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPaymentFilter(item.value)}
                    className={cn(
                      "h-8 rounded-md border text-sm font-medium whitespace-nowrap transition-colors sm:min-w-[7rem]",
                      active
                        ? "border-transparent bg-primary text-primary-foreground"
                        : "border-input bg-transparent text-foreground hover:bg-muted",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
          {filteredRows.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              {searchQuery.trim()
                ? `Не найдено участников по запросу «${searchQuery}»`
                : paymentFilter === "unpaid"
                  ? "Нет неоплаченных участников."
                  : paymentFilter === "paid"
                    ? "Нет оплаченных участников."
                    : "Никого не найдено."}
            </p>
          ) : (
            <>
              {/* Карточки — только на телефоне: с планшета уже помещается
                  таблица (4 колонки), и она информативнее карточек. На
                  телефоне статус оплаты и взвешивания вынесены вниз
                  карточки с подписями, чтобы селект не ломал шапку. */}
              <ul className="grid gap-2.5 md:hidden">
                {filteredRows.map((row) => {
                  const saving = savingPaidId === row.paidId;
                  return (
                    <li
                      key={row.key}
                      className="flex flex-col gap-2 rounded-lg border px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="min-w-0 flex-1 truncate font-medium">
                            {row.name}
                          </p>
                          {row.kind === "onsite" ? (
                            <span className="rounded-md bg-sky-500/10 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-sky-700 dark:text-sky-300">
                              На месте
                            </span>
                          ) : null}
                        </div>
                        {row.email ? (
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {row.email}
                          </p>
                        ) : null}
                        {row.organization ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {row.organization}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-col gap-2 border-t pt-2">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-muted-foreground">
                              Оплата
                            </p>
                            {/* Клик по закрытой оплате должен объясняться:
                                триггер остаётся на месте, но pointer-events
                                уходит обёртке — она покажет тост с причиной. */}
                            <span
                              className="inline-flex"
                              title={
                                paymentLocked ? "Оплата недоступна" : undefined
                              }
                              onClick={() => {
                                if (paymentLocked) {
                                  notify.error(paymentLockedMessage);
                                }
                              }}
                            >
                              <Select
                                value={row.isPaid ? "paid" : "unpaid"}
                                disabled={saving || paymentLocked}
                                onValueChange={(value) =>
                                  void handleSetPaid(row, value === "paid")
                                }
                              >
                                <SelectTrigger
                                  size="sm"
                                  className={cn(
                                    row.isPaid
                                      ? "w-[8.5rem] border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                                      : "w-[8.5rem] border-amber-500/30 text-amber-700 dark:text-amber-300",
                                    paymentLocked && "pointer-events-none",
                                  )}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="unpaid">
                                    Не оплачено
                                  </SelectItem>
                                  <SelectItem value="paid">Оплаченo</SelectItem>
                                </SelectContent>
                              </Select>
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            Взвешивание
                          </span>
                          <span
                            className={cn(
                              "text-sm",
                              row.weighed
                                ? "font-medium text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground",
                            )}
                          >
                            {row.weighed ? "Взвешен" : "Не взвешен"}
                          </span>
                        </div>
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
                      const saving = savingPaidId === row.paidId;
                      return (
                        <TableRow key={row.key}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{row.name}</span>
                              {row.kind === "onsite" ? (
                                <span className="rounded-md bg-sky-500/10 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-sky-700 dark:text-sky-300">
                                  На месте
                                </span>
                              ) : null}
                            </div>
                            {row.email ? (
                              <div className="text-xs text-muted-foreground">
                                {row.email}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell>{row.organization || "—"}</TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-muted-foreground">
                                  Оплата
                                </span>
                              </div>
                              {/* См. мобильный список: клик по закрытой оплате
                                  уходит обёртке и объясняется тостом. */}
                              <span
                                className="inline-flex"
                                title={
                                  paymentLocked
                                    ? "Оплата недоступна"
                                    : undefined
                                }
                                onClick={() => {
                                  if (paymentLocked) {
                                    notify.error(paymentLockedMessage);
                                  }
                                }}
                              >
                                <Select
                                  value={row.isPaid ? "paid" : "unpaid"}
                                  disabled={saving || paymentLocked}
                                  onValueChange={(value) =>
                                    void handleSetPaid(row, value === "paid")
                                  }
                                >
                                  <SelectTrigger
                                    size="sm"
                                    className={cn(
                                      row.isPaid
                                        ? "min-w-[9.5rem] border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                                        : "min-w-[9.5rem] border-amber-500/30 text-amber-700 dark:text-amber-300",
                                      paymentLocked && "pointer-events-none",
                                    )}
                                  >
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="unpaid">
                                      Не оплачено
                                    </SelectItem>
                                    <SelectItem value="paid">
                                      Оплаченo
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span
                              className={
                                row.weighed
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-muted-foreground"
                              }
                            >
                              {row.weighed ? "Взвешен" : "Не взвешен"}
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
