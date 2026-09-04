'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowLeft, Ban } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { ConfirmModal } from '@/shared/ui/confirm-modal';
import { CancelEventModal } from '@/features/manage-event';
import { notify } from '@/shared/ui/notify';
import { useEvent, endEvent } from '@/entities/event';
import {
  useEventFights,
  useMatsByEvent,
  getJudgesByEvent,
  getBracketsByEvent,
} from '@/entities/bracket';
import { useEventRegistrations } from '@/entities/event';
import { useCompetitionRegistrations } from '@/entities/participant';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import { ApiError } from '@/shared/api/http';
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
  const [endingEvent, setEndingEvent] = useState(false);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);

  const pathname = usePathname();

  const { data: eventData, refetch: refetchEvent } = useEvent(eventId);
  const { data: eventRegistrations } = useEventRegistrations(eventId);
  const { data: competitionRegistrations } = useCompetitionRegistrations(eventId);
  const { data: mats } = useMatsByEvent(eventId);
  const { data: eventJudges, refetch: refetchJudges } = useAsyncResource(
    () => getJudgesByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) },
  );
  const { data: fights } = useEventFights(eventId, undefined, {
    enabled: Boolean(eventId),
  });
  const { data: brackets } = useAsyncResource(
    () => getBracketsByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) },
  );

  // Обновляем судей при возврате на страницу (после распределения на /mats)
  useEffect(() => {
    void refetchJudges();
  }, [pathname, refetchJudges]);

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

  const finishStage = stages.find((stage) => stage.id === 'finish');
  const finishLocked =
    finishStage?.state === 'blocked' ||
    (finishStage?.missing?.length ?? 0) > 0;
  const finishBlockedBy = finishStage?.missing ?? [];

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
      <div className="mb-6 mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Link
          href={`/events/${eventId}`}
          className="inline-flex items-center gap-1 text-sm text-[var(--main-blue)] underline-offset-2 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Вернуться к событию
        </Link>
        {!isEventOver && !isEventCancelled ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsCancelDialogOpen(true)}
            className="h-7 gap-1.5 border-red-300 px-2.5 text-xs text-red-700 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/30"
          >
            <Ban className="h-3.5 w-3.5" />
            Отменить соревнование
          </Button>
        ) : null}
      </div>

      {isEventOver ? (
        <div className="mb-6">
          <FinishedEventNotice />
        </div>
      ) : null}

      <StageChecklist
        stages={stages}
        onCtaClick={(stage) => {
          if (stage.id === "finish") setIsEndEventDialogOpen(true);
        }}
      />

      <CancelEventModal
        isOpen={isCancelDialogOpen}
        onClose={() => setIsCancelDialogOpen(false)}
        eventId={eventId}
        eventName={eventData?.title || "Без названия"}
        onSuccess={() => void refetchEvent()}
      />

      <ConfirmModal
        open={isEndEventDialogOpen}
        onOpenChange={setIsEndEventDialogOpen}
        title={finishLocked ? "Завершение недоступно" : "Завершение соревнования"}
        description={
          finishLocked
            ? `Сначала: ${finishBlockedBy.join('; ')}`
            : 'Вы уверены, что хотите завершить это соревнование? Это действие нельзя отменить. После завершения соревнование будет помечено как завершенное.'
        }
        confirmLabel="Завершить соревнование"
        confirmPendingLabel="Завершение..."
        pending={endingEvent}
        variant="destructive"
        onConfirm={finishLocked ? () => {} : () => void handleEndEvent()}
      />
    </div>
  );
}
