"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { ArrowLeft, Ban, CircleAlert } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { CancelEventModal } from "@/features/manage-event";
import { notify } from "@/shared/ui/notify";
import {
  eventStageLock,
  useEvent,
  endEvent,
  startEvent,
} from "@/entities/event";
import {
  useEventFights,
  useMatsByEvent,
  useEventJudges,
  useBracketsByEvent,
} from "@/entities/bracket";
import { useEventRegistrations } from "@/entities/event";
import {
  useCompetitionRegistrations,
  isSamePersonAsCompetitionReg,
} from "@/entities/participant";
import { isPlatformAdmin, useMe } from "@/entities/user";
import { notifyApiError } from "@/shared/api/notifyError";
import { getQueryClient, queryKeys } from "@/shared/lib/query";
import { Loader } from "@/shared/ui/loader";
import { BoardError } from "@/shared/ui/board-error";
import { buildStages } from "../lib/stages";
import {
  StageChecklist,
  CancelledEventNotice,
  FinishedEventNotice,
} from "./StageChecklist";

export default function EventAdminOverview() {
  const params = useParams();
  const eventId = params?.id as string;
  const [isEndEventDialogOpen, setIsEndEventDialogOpen] = useState(false);
  const [isStartEventDialogOpen, setIsStartEventDialogOpen] = useState(false);
  const [endingEvent, setEndingEvent] = useState(false);
  const [startingEvent, setStartingEvent] = useState(false);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);

  const router = useRouter();
  const { me, loading: meLoading } = useMe();
  const canAccess = isPlatformAdmin(me);

  useEffect(() => {
    if (meLoading) return;
    if (!canAccess) {
      router.push(me?.isJudge && eventId ? `/admin/${eventId}/mats` : "/");
    }
  }, [meLoading, canAccess, me?.isJudge, eventId, router]);

  const {
    data: eventData,
    refetch: refetchEvent,
    error: eventError,
  } = useEvent(eventId);
  const { data: eventRegistrations, error: eventRegistrationsError } =
    useEventRegistrations(eventId);
  const {
    data: competitionRegistrations,
    error: competitionRegistrationsError,
  } = useCompetitionRegistrations(eventId);
  const {
    data: mats,
    refetch: refetchMats,
    error: matsError,
  } = useMatsByEvent(eventId);
  const { data: eventJudges, error: eventJudgesError } = useEventJudges(
    eventId,
    {
      enabled: Boolean(eventId) && canAccess,
    },
  );
  const { data: fights, error: fightsError } = useEventFights(
    eventId,
    undefined,
    {
      enabled: Boolean(eventId) && canAccess,
    },
  );
  const { data: brackets, error: bracketsError } = useBracketsByEvent(eventId, {
    enabled: Boolean(eventId) && canAccess,
  });

  useEffect(() => {
    if (!eventId || !canAccess) return;
    const client = getQueryClient();
    void client.invalidateQueries({
      queryKey: queryKeys.mats.byEvent(eventId),
    });
    void client.invalidateQueries({ queryKey: queryKeys.fights.all });
    void client.invalidateQueries({
      queryKey: queryKeys.events.detail(eventId),
    });
    void client.invalidateQueries({
      queryKey: queryKeys.eventRegistrations.byEvent(eventId),
    });
    void client.invalidateQueries({
      queryKey: queryKeys.competitionRegistrations.byEvent(eventId),
    });
  }, [eventId, canAccess]);

  /** Регистраций на событие ещё без записи взвешивания. */
  const pendingWeighCount = useMemo(
    () =>
      (eventRegistrations ?? []).filter(
        (eventReg) =>
          !(competitionRegistrations ?? []).some((compReg) =>
            isSamePersonAsCompetitionReg(eventReg, compReg),
          ),
      ).length,
    [eventRegistrations, competitionRegistrations],
  );

  const overviewError =
    eventError ??
    eventRegistrationsError ??
    competitionRegistrationsError ??
    matsError ??
    eventJudgesError ??
    fightsError ??
    bracketsError ??
    null;

  const refetchOverview = async () => {
    await Promise.all([refetchEvent(), refetchMats()]);
  };

  if (meLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  if (!canAccess) {
    return null;
  }

  if (overviewError) {
    return (
      <BoardError
        error={overviewError}
        fallback="Не удалось загрузить этапы соревнования."
        onRetry={refetchOverview}
      />
    );
  }

  // Состояние события читаем через общую политику: те же флаги, что на досках.
  const lock = eventStageLock(eventData);
  const totalRegistrations = eventRegistrations?.length || 0;
  const weighedCount = competitionRegistrations?.length || 0;

  const stages = buildStages({
    event: eventData || null,
    mats: mats || [],
    eventJudges: eventJudges || [],
    registrations: totalRegistrations,
    weighed: weighedCount,
    pendingWeigh: pendingWeighCount,
    brackets: brackets || [],
    fights: fights || [],
    weighingConfirmed: eventData?.weighingConfirmed ?? false,
  });

  const handleStartEvent = async () => {
    setStartingEvent(true);
    try {
      await startEvent(eventId);
      notify.success("Соревнование начато");
      setIsStartEventDialogOpen(false);
      await refetchEvent();
    } catch (error) {
      notifyApiError(error, "Не удалось начать соревнование");
    } finally {
      setStartingEvent(false);
    }
  };

  const handleEndEvent = async () => {
    setEndingEvent(true);
    try {
      await endEvent(eventId);
      notify.success("Соревнование завершено");
      setIsEndEventDialogOpen(false);
      await refetchEvent();
    } catch (error) {
      notifyApiError(error, "Не удалось завершить соревнование");
    } finally {
      setEndingEvent(false);
    }
  };

  if (lock.cancelled) {
    return (
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">
          {eventData?.title || "Этапы соревнования"}
        </h1>
        <div className="mt-6">
          <CancelledEventNotice />
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">
        {eventData?.title || "Этапы соревнования"}
      </h1>
      <Link
        href={`/events/${eventId}`}
        className="mt-1 inline-flex items-center gap-1 text-sm text-[var(--main-blue)] underline-offset-2 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Вернуться к событию
      </Link>

      {lock.isOver ? (
        <div className="mt-4">
          <FinishedEventNotice />
        </div>
      ) : null}

      <StageChecklist
        stages={stages}
        eventId={eventId}
        onCtaClick={(stage) => {
          if (stage.id === "finish") {
            setIsEndEventDialogOpen(true);
            return;
          }
          if (
            stage.id === "fights" &&
            !lock.started &&
            (brackets?.length ?? 0) > 0
          ) {
            setIsStartEventDialogOpen(true);
            return;
          }
          void router.push(stage.href);
        }}
      />

      {!lock.isOver && !lock.cancelled ? (
        <div className="mt-8 flex justify-center border-t border-border pt-4 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsCancelDialogOpen(true)}
            className="h-9 w-full gap-1.5 border-[var(--muted-red)] text-[var(--muted-red)] hover:bg-red-50 hover:text-red-800 sm:w-auto dark:text-red-300 dark:hover:bg-red-950/30"
          >
            <Ban className="h-3.5 w-3.5" />
            Отменить соревнование
          </Button>
        </div>
      ) : null}

      <CancelEventModal
        isOpen={isCancelDialogOpen}
        onClose={() => setIsCancelDialogOpen(false)}
        eventId={eventId}
        eventName={eventData?.title || "Без названия"}
        onSuccess={() => void refetchEvent()}
      />

      <ConfirmModal
        open={isStartEventDialogOpen}
        onOpenChange={setIsStartEventDialogOpen}
        title="Начало соревнования"
        description={
          <>
            <p>
              После начала нельзя будет менять участников и турнирные сетки.
            </p>
            <p className="mt-3 flex items-start gap-2 font-medium text-amber-700 dark:text-amber-300">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              Это действие нельзя отменить.
            </p>
          </>
        }
        confirmLabel="Начать соревнование"
        pending={startingEvent}
        onConfirm={() => void handleStartEvent()}
      />

      <ConfirmModal
        open={isEndEventDialogOpen}
        onOpenChange={setIsEndEventDialogOpen}
        title="Завершение соревнования"
        description="Все бои завершены. После завершения соревнование будет помечено как завершенное, и внесение изменений станет недоступно. Это действие нельзя отменить."
        confirmLabel="Завершить соревнование"
        pending={endingEvent}
        variant="destructive"
        onConfirm={() => void handleEndEvent()}
      />
    </div>
  );
}
