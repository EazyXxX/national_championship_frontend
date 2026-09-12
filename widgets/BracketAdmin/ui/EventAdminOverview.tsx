'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { ArrowLeft, Ban, CircleAlert } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { ConfirmModal } from '@/shared/ui/confirm-modal';
import { CancelEventModal } from '@/features/manage-event';
import { notify } from '@/shared/ui/notify';
import { useEvent, endEvent, startEvent } from '@/entities/event';
import {
  useEventFights,
  useMatsByEvent,
  getJudgesByEvent,
  getBracketsByEvent,
} from '@/entities/bracket';
import { useEventRegistrations } from '@/entities/event';
import { useCompetitionRegistrations } from '@/entities/participant';
import { isPlatformAdmin, useMe } from '@/entities/user';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import { ApiError } from '@/shared/api/http';
import { getQueryClient, queryKeys } from '@/shared/lib/query';
import { Loader } from '@/shared/ui/loader';
import { ProgressIndicator } from '@/shared/ui/progress-indicator';
import { buildStages } from '../lib/stages';
import {
  StageChecklist,
  CancelledEventNotice,
  FinishedEventNotice,
} from './StageChecklist';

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
      router.push(me?.isJudge && eventId ? `/admin/${eventId}/mats` : '/');
    }
  }, [meLoading, canAccess, me?.isJudge, eventId, router]);

  const { data: eventData, refetch: refetchEvent } = useEvent(eventId);
  const { data: eventRegistrations } = useEventRegistrations(eventId);
  const { data: competitionRegistrations } = useCompetitionRegistrations(eventId);
  const { data: mats } = useMatsByEvent(eventId);
  const { data: eventJudges } = useAsyncResource(
    () => getJudgesByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) && canAccess },
  );
  const { data: fights } = useEventFights(eventId, undefined, {
    enabled: Boolean(eventId) && canAccess,
  });
  const { data: brackets } = useAsyncResource(
    () => getBracketsByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) && canAccess },
  );

  useEffect(() => {
    if (!eventId || !canAccess) return;
    const client = getQueryClient();
    void client.invalidateQueries({ queryKey: queryKeys.mats.byEvent(eventId) });
    void client.invalidateQueries({ queryKey: queryKeys.fights.all });
    void client.invalidateQueries({ queryKey: queryKeys.events.detail(eventId) });
    void client.invalidateQueries({
      queryKey: queryKeys.eventRegistrations.byEvent(eventId),
    });
    void client.invalidateQueries({
      queryKey: queryKeys.competitionRegistrations.byEvent(eventId),
    });
  }, [eventId, canAccess]);

  if (meLoading || !canAccess) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  const isEventOver = eventData?.isOver || false;
  const isEventCancelled = Boolean(eventData?.cancelledAt);
  const totalRegistrations = eventRegistrations?.length || 0;
  const weighedCount = competitionRegistrations?.length || 0;

  const stages = buildStages({
    event: eventData || null,
    mats: mats || [],
    eventJudges: eventJudges || [],
    registrations: totalRegistrations,
    weighed: weighedCount,
    brackets: brackets || [],
    fights: fights || [],
    weighingConfirmed: eventData?.weighingConfirmed ?? false,
  });

  // Сводная статистика соревнования для экрана «Этапы».
  const summary = (() => {
    const bracketList = brackets || [];
    const readyFights = (fights || []).filter(
      (f) => !(f.isBye && (!f.participant1 || !f.participant2)),
    );
    const completed = readyFights.filter((f) => f.status === 'COMPLETED').length;
    const live = readyFights.filter(
      (f) => f.status === 'IN_PROGRESS' || f.status === 'PAUSED',
    ).length;
    return {
      brackets: bracketList.length,
      mats: (mats || []).length,
      registrations: totalRegistrations,
      weighed: weighedCount,
      fights: readyFights.length,
      completed,
      live,
    };
  })();

  const handleStartEvent = async () => {
    setStartingEvent(true);
    try {
      await startEvent(eventId);
      notify.success('Соревнование начато');
      setIsStartEventDialogOpen(false);
      await refetchEvent();
    } catch (error) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : 'Ошибка при начале соревнования',
      );
    } finally {
      setStartingEvent(false);
    }
  };

  const handleEndEvent = async () => {
    setEndingEvent(true);
    try {
      await endEvent(eventId);
      notify.success('Соревнование завершено');
      setIsEndEventDialogOpen(false);
      await refetchEvent();
    } catch (error) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : 'Ошибка при завершении соревнования',
      );
    } finally {
      setEndingEvent(false);
    }
  };

  if (isEventCancelled) {
    return (
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">
          {eventData?.title || 'Этапы соревнования'}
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
        {eventData?.title || 'Этапы соревнования'}
      </h1>
      <Link
        href={`/events/${eventId}`}
        className="mt-1 mb-6 inline-flex items-center gap-1 text-sm text-[var(--main-blue)] underline-offset-2 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Вернуться к событию
      </Link>

      {isEventOver ? (
        <div className="mb-6">
          <FinishedEventNotice />
        </div>
      ) : null}

      {/* Компактный ориентир по прогрессу; подробности — на странице «Статистика». */}
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-card px-3 py-2.5 text-sm shadow-sm">
        <span className="text-muted-foreground">
          Сеток: <span className="font-semibold text-foreground">{summary.brackets}</span>
        </span>
        <span className="text-muted-foreground">
          Ковров: <span className="font-semibold text-foreground">{summary.mats}</span>
        </span>
        <span className="text-muted-foreground">
          Взвешено:{' '}
          <span className="font-semibold text-foreground">
            {summary.weighed}/{summary.registrations}
          </span>
        </span>
        <div className="min-w-[11rem] flex-1">
          <ProgressIndicator
            completed={summary.completed}
            total={summary.fights}
            live={summary.live}
            href={`/admin/${eventId}/stats`}
          />
        </div>
      </div>

      <StageChecklist
        stages={stages}
        onCtaClick={(stage) => {
          if (stage.id === "finish") {
            setIsEndEventDialogOpen(true);
            return;
          }
          if (
            stage.id === "fights" &&
            !eventData?.startedAt &&
            (brackets?.length ?? 0) > 0
          ) {
            setIsStartEventDialogOpen(true);
            return;
          }
          void router.push(stage.href);
        }}
      />

      {!isEventOver && !isEventCancelled ? (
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
