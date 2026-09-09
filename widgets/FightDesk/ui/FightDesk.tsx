'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { isPlatformAdmin, useMe } from '@/entities/user';
import { useJudgeEventAccess, type BracketParticipant } from '@/entities/bracket';
import { useEffect, useState, useRef, useCallback } from 'react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Modal } from '@/shared/ui/modal';
import { ConfirmModal } from '@/shared/ui/confirm-modal';
import {
  setAppFullscreen,
  useAppFullscreenLayout,
  useDocumentFullscreen,
} from '@/shared/hooks/useDocumentFullscreen';
import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  Play,
  Square,
  Pause,
  PlayCircle,
  Maximize2,
  Minimize2,
  Undo2,
  RotateCcw,
} from 'lucide-react';
import { FighterCard } from './fighter-card';
import { useFightDesk, type SideKey } from '@/widgets/FightDesk/model/use-fight-desk';
import {
  JUDGE_DECISION_REASON_OTHER,
  JUDGE_DECISION_REASON_PRESETS,
} from '@/widgets/FightDesk/model/fight-helpers';
import { Label } from '@/shared/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';

function fighterName(p: Pick<BracketParticipant, 'firstName' | 'lastName' | 'middleName'> | null) {
  if (!p) return 'Участник';
  return `${p.lastName} ${p.firstName}${p.middleName ? ` ${p.middleName}` : ''}`;
}

function shortName(p: Pick<BracketParticipant, 'firstName' | 'lastName'> | null) {
  if (!p) return 'участник';
  return `${p.lastName} ${p.firstName}`;
}

type PendingTerminal =
  | { type: 'stop' }
  | { type: 'reopen' }
  | { type: 'surrender'; side: SideKey }
  | { type: 'injury'; side: SideKey }
  | { type: 'dq'; side: SideKey };

function FightTimer({
  startTime,
  endTime,
  isRunning,
  isPaused,
  pausedAt,
  totalPausedDuration,
  compact = false,
  isCompleted = false,
}: {
  startTime: string | null | undefined;
  endTime?: string | null | undefined;
  isRunning: boolean;
  isPaused: boolean;
  pausedAt: string | null | undefined;
  totalPausedDuration: number | null | undefined;
  compact?: boolean;
  isCompleted?: boolean;
}) {
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (!startTime) {
      setElapsed(0);
      return;
    }

    const computeElapsed = () => {
      const start = new Date(startTime).getTime();
      const paused = totalPausedDuration || 0;

      if (isCompleted) {
        const end = endTime ? new Date(endTime).getTime() : Date.now();
        return Math.max(0, Math.floor((end - start - paused * 1000) / 1000));
      }
      if (isPaused) {
        // Prefer pausedAt; if missing after reopen, fall back to last endTime.
        const pauseRef = pausedAt || endTime;
        if (pauseRef) {
          const pause = new Date(pauseRef).getTime();
          return Math.max(0, Math.floor((pause - start - paused * 1000) / 1000));
        }
      }
      if (isRunning) {
        return Math.max(
          0,
          Math.floor((Date.now() - start - paused * 1000) / 1000),
        );
      }
      return 0;
    };

    setElapsed(computeElapsed());
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setElapsed(computeElapsed());
      }, 1000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [
    startTime,
    endTime,
    isRunning,
    isPaused,
    pausedAt,
    totalPausedDuration,
    isCompleted,
  ]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const timeLabel = formatTime(elapsed);
  const wideTime = timeLabel.length > 5;

  return (
    <div
      className={
        compact
          ? `flex h-full min-h-[4.25rem] flex-col items-center justify-center rounded-lg border border-gray-200 bg-white px-2.5 py-1 shadow-sm dark:border-gray-600 dark:bg-gray-900/70 ${wideTime ? 'min-w-[6.5rem]' : 'min-w-[5.75rem]'}`
          : `flex h-full min-h-[4.75rem] flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-3 py-1.5 shadow-sm dark:border-gray-600 dark:bg-gray-900/70 ${wideTime ? 'min-w-[8rem]' : 'min-w-[7rem]'}`
      }
    >
      <div
        className={
          compact
            ? `font-mono font-bold leading-none tracking-tight text-[var(--main-red)] tabular-nums ${wideTime ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'}`
            : `font-mono font-bold leading-none tracking-tight text-[var(--main-red)] tabular-nums ${wideTime ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'}`
        }
      >
        {timeLabel}
      </div>
      <div
        className={
          compact
            ? 'mt-0.5 text-[9px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400'
            : 'mt-1 text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400'
        }
      >
        {isCompleted
          ? 'Бой завершён'
          : isPaused
            ? 'Пауза'
            : isRunning
              ? 'Бой идет'
              : 'Бой не начат'}
      </div>
    </div>
  );
}

export default function JudgeFightPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlFullscreen = searchParams?.get('fullscreen') === '1';
  const documentFullscreen = useDocumentFullscreen();
  const isFullscreen = useAppFullscreenLayout();
  const eventId = (params?.id as string) || '';
  const fightId = (params?.fightId as string) || '';
  const { me, loading: meLoading } = useMe();
  const access = useJudgeEventAccess(eventId);

  const user = me;
  const isJudge = Boolean(user?.isJudge);
  const isAuth = Boolean(user);
  const roleCanOperate = isJudge || isPlatformAdmin(user);

  const fightDesk = useFightDesk(fightId, eventId, {
    judgeUserId: isJudge ? user?.id : null,
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState<PendingTerminal | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [requestingStop, setRequestingStop] = useState(false);
  const [decisionReasonPreset, setDecisionReasonPreset] = useState('');

  const fightAllowed =
    access.isAdmin ||
    (access.isJudgeOnly &&
      access.assignedToEvent &&
      access.canAccessFight(fightDesk.fight));

  const accessReady =
    !meLoading &&
    !access.fightAccessLoading &&
    !(fightDesk.loading && !fightDesk.fight);

  const syncFullscreenUrl = useCallback(
    (next: boolean) => {
      const basePath = `/admin/${eventId}/fights/${fightId}`;
      const hasParam = searchParams?.get('fullscreen') === '1';
      if (next && !hasParam) {
        router.replace(`${basePath}?fullscreen=1`, { scroll: false });
      } else if (!next && hasParam) {
        router.replace(basePath, { scroll: false });
      }
    },
    [eventId, fightId, router, searchParams],
  );

  const requestFullscreen = useCallback(async () => {
    if (document.fullscreenElement) return;
    // Fullscreen the document root so portaled modals (Stop confirm, etc.)
    // stay visible — portals render under <body>, outside FightDesk's node.
    await document.documentElement.requestFullscreen();
  }, []);

  const exitFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) return;
    await document.exitFullscreen();
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (isFullscreen) {
      // Drop layout immediately — do not wait for router to clear ?fullscreen=1.
      setAppFullscreen(false);
      syncFullscreenUrl(false);
      try {
        await exitFullscreen();
      } catch {
        /* ignore */
      }
      return;
    }

    // Apply FS layout before the browser paints the expanded surface.
    setAppFullscreen(true);
    syncFullscreenUrl(true);
    try {
      await requestFullscreen();
    } catch {
      // Native FS unavailable — keep app fullscreen via layout flag + URL.
    }
  }, [isFullscreen, requestFullscreen, exitFullscreen, syncFullscreenUrl]);

  const wasDocumentFullscreen = useRef(false);

  useEffect(() => {
    if (documentFullscreen && !wasDocumentFullscreen.current) {
      setAppFullscreen(true);
      syncFullscreenUrl(true);
    } else if (!documentFullscreen && wasDocumentFullscreen.current) {
      setAppFullscreen(false);
      syncFullscreenUrl(false);
    }
    wasDocumentFullscreen.current = documentFullscreen;
  }, [documentFullscreen, syncFullscreenUrl]);

  // Deep-link / refresh with ?fullscreen=1 — bootstrap once, never re-enter from a stale URL after exit.
  const urlBootstrapDone = useRef(false);
  useEffect(() => {
    if (!urlFullscreen || urlBootstrapDone.current || document.fullscreenElement) return;
    urlBootstrapDone.current = true;
    setAppFullscreen(true);
    void requestFullscreen().catch(() => {
      /* URL-only fullscreen */
    });
  }, [urlFullscreen, requestFullscreen]);

  useEffect(() => {
    return () => {
      setAppFullscreen(false);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!accessReady) return;
    if (!isAuth || !roleCanOperate) {
      router.push('/');
      return;
    }
    if (access.isJudgeOnly && !access.assignedToEvent) {
      router.push('/admin');
      return;
    }
    if (fightDesk.fight && !fightAllowed) {
      router.push(eventId ? `/admin/${eventId}/mats` : '/admin');
    }
  }, [
    accessReady,
    isAuth,
    roleCanOperate,
    access.isJudgeOnly,
    access.assignedToEvent,
    fightDesk.fight,
    fightAllowed,
    eventId,
    router,
  ]);

  if (meLoading || access.fightAccessLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if (!isAuth || !roleCanOperate) return null;
  if (access.isJudgeOnly && !access.assignedToEvent) return null;
  if (fightDesk.fight && !fightAllowed) return null;

  if (fightDesk.loading && !fightDesk.fight) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if ((fightDesk.error && !fightDesk.fight) || !fightDesk.fight) {
    return (
      <div>
        <div className="rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700">
          <p>
            {fightDesk.error
              ? `Ошибка при загрузке боя: ${fightDesk.error.message}`
              : 'Бой не найден'}
          </p>
        </div>
        <Button
          onClick={() => router.push(`/admin/${eventId}/mats`)}
          className="mt-4"
          variant="outline"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Вернуться к коврам
        </Button>
      </div>
    );
  }

  const {
    fight,
    nextFight,
    categoryLabel,
    updatingScores,
    decisionOpen,
    decisionReason,
    submittingDecision,
    isFightRunning,
    isFightPaused,
    canStart,
    startBlockedReason,
    canStop,
    canPause,
    canResume,
    canEditScores,
    canUndo,
    lastUndoLabel,
    canReopen,
    isScoreDraw,
    handleStartFight,
    handleStopFight,
    handleRequestStop,
    handleEnsurePaused,
    handleSubmitDecision,
    handleAddTime,
    handlePauseFight,
    handleResumeFight,
    handleAdjustScore,
    handleSurrender,
    handleInjury,
    handleDisqualification,
    handleAdjustPenalty,
    handleUndo,
    handleReopen,
    setDecisionOpen,
  } = fightDesk;

  const confirmCopy = (() => {
    if (!pending) return null;
    const red = shortName(fight.participant1);
    const blue = shortName(fight.participant2);
    if (pending.type === 'stop') {
      return {
        title: 'Завершить бой?',
        description:
          'Таймер на паузе. Отмена оставит бой на паузе — можно возобновить. Подтверждение зафиксирует результат по очкам.',
        confirmLabel: 'Завершить',
        cancelLabel: 'Отмена',
      };
    }
    if (pending.type === 'reopen') {
      return {
        title: 'Отменить результат боя?',
        description:
          'Победитель будет снят со следующего боя в сетке. Текущий бой вернётся в паузу — можно изменить счёт или исход. Нельзя, если следующий бой уже начат или сыгран.',
        confirmLabel: 'Отменить результат',
        cancelLabel: undefined as string | undefined,
      };
    }
    const target = pending.side === 'P1' ? red : blue;
    const winner = pending.side === 'P1' ? blue : red;
    if (pending.type === 'surrender') {
      return {
        title: `Сдача: ${target}?`,
        description: `Бой будет завершён. Победитель — ${winner}.`,
        confirmLabel: 'Подтвердить сдачу',
        cancelLabel: undefined as string | undefined,
      };
    }
    if (pending.type === 'injury') {
      return {
        title: `Травма: ${target}?`,
        description: `Бой будет завершён. Победитель — ${winner}.`,
        confirmLabel: 'Подтвердить травму',
        cancelLabel: undefined as string | undefined,
      };
    }
    return {
      title: `Дисквалификация: ${target}?`,
      description: `Бой будет завершён. Победитель — ${winner}.`,
      confirmLabel: 'Подтвердить дисквалификацию',
      cancelLabel: undefined as string | undefined,
    };
  })();

  const runPending = async () => {
    if (!pending) return;
    setConfirming(true);
    try {
      if (pending.type === 'stop') await handleStopFight();
      else if (pending.type === 'reopen') await handleReopen();
      else if (pending.type === 'surrender') await handleSurrender(pending.side);
      else if (pending.type === 'injury') await handleInjury(pending.side);
      else await handleDisqualification(pending.side);
      setPending(null);
    } catch {
      /* ошибка уже показана notify */
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col overflow-hidden bg-gray-50 dark:bg-zinc-900'
          : 'flex flex-col overflow-y-auto bg-gray-50 dark:bg-zinc-900 lg:max-h-[calc(100dvh-3rem)] lg:overflow-hidden'
      }
    >
      <header
        className={
          isFullscreen
            ? 'shrink-0 border-b border-gray-200/80 px-4 py-2.5 dark:border-gray-700/80 sm:px-5'
            : 'shrink-0 border-b border-gray-200/70 px-4 py-2.5 dark:border-gray-700/60 sm:px-5'
        }
      >
        <div>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="flex shrink-0 flex-col items-stretch gap-1">
              <Button
                onClick={() => router.push(`/admin/${eventId}/mats`)}
                variant="ghost"
                size="sm"
                className="h-8 justify-start px-2 text-gray-500 dark:text-gray-400"
              >
                <ArrowLeft className="h-4 w-4 sm:mr-1.5" />
                <span className="hidden sm:inline">К коврам</span>
              </Button>

              {fight.status === 'COMPLETED' && nextFight ? (
                <Button
                  onClick={() =>
                    router.push(`/admin/${eventId}/fights/${nextFight.id}`)
                  }
                  size="sm"
                  className="h-8 justify-start bg-[var(--main-red)] px-2.5 text-white hover:bg-[var(--main-red)] hover:opacity-90"
                >
                  Следующий бой
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              ) : null}
            </div>

            <p className="min-w-0 flex-1 self-center truncate px-2 text-center text-xs text-muted-foreground sm:text-sm">
              {categoryLabel}
              {fight.isFinal ? ' · Финал' : ''}
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleFullscreen}
              className="mt-0.5 h-8 shrink-0 gap-1.5 border-gray-300 px-3 dark:border-gray-600"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">
                {isFullscreen ? 'Свернуть' : 'Полный экран'}
              </span>
            </Button>
          </div>

          <div
            className={
              isFullscreen
                ? 'mt-6 grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-4'
                : 'mt-5 grid grid-cols-1 items-stretch gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-3'
            }
          >
            <div className="hidden min-w-0 sm:block" aria-hidden />

            <div className="flex justify-center">
              <FightTimer
                startTime={fight.actualStartTime}
                endTime={fight.actualEndTime}
                isRunning={isFightRunning}
                isPaused={isFightPaused}
                pausedAt={fight.pausedAt}
                totalPausedDuration={fight.totalPausedDuration}
                compact={!isFullscreen}
                isCompleted={fight.status === 'COMPLETED'}
              />
            </div>

            <div className="flex min-w-0 items-start justify-center gap-1.5 sm:justify-end">
              {fight.status !== 'COMPLETED' ? (
                <Button
                  type="button"
                  onClick={() => void handleUndo()}
                  disabled={!canUndo}
                  tabIndex={canUndo ? undefined : -1}
                  aria-hidden={!canUndo}
                  className={
                    isFullscreen
                      ? `h-10 shrink-0 gap-1 bg-amber-600 px-2.5 text-sm font-semibold text-white hover:bg-amber-700 ${canUndo ? '' : 'pointer-events-none invisible'}`
                      : `h-9 shrink-0 gap-1 bg-amber-600 px-2 text-xs font-semibold text-white hover:bg-amber-700 ${canUndo ? '' : 'pointer-events-none invisible'}`
                  }
                >
                  <Undo2 className="h-3.5 w-3.5 shrink-0" />
                  Отмена
                </Button>
              ) : null}

              {fight.status === 'COMPLETED' ? (
                canReopen ? (
                  <div
                    className={
                      isFullscreen
                        ? 'flex flex-col items-end gap-1.5'
                        : 'flex flex-col items-end gap-1'
                    }
                  >
                    <Button
                      type="button"
                      onClick={() => setPending({ type: 'reopen' })}
                      disabled={updatingScores}
                      className={
                        isFullscreen
                          ? 'h-10 gap-1.5 bg-orange-600 px-3 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50'
                          : 'h-9 gap-1.5 bg-orange-600 px-2.5 text-xs font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm'
                      }
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                      Отменить результат
                    </Button>
                    <p className="max-w-full text-right text-[11px] leading-snug text-muted-foreground sm:whitespace-nowrap sm:text-xs sm:leading-none">
                      Допускается пересмотр зафиксированного результата боя
                    </p>
                  </div>
                ) : null
              ) : (
                <div
                  className={
                    isFullscreen
                      ? 'flex w-full max-w-[23rem] flex-col justify-center gap-1.5'
                      : 'flex w-full max-w-[22rem] flex-col justify-center gap-1'
                  }
                >
                  <div className="grid grid-cols-[1fr_1.45fr_1fr] gap-1.5">
                    <Button
                      onClick={handleStartFight}
                      disabled={!canStart}
                      className={
                        isFullscreen
                          ? 'h-10 gap-1 bg-green-600 px-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40'
                          : 'h-9 gap-1 bg-green-600 px-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40'
                      }
                      title={startBlockedReason ?? undefined}
                    >
                      <Play className="h-3.5 w-3.5 shrink-0" />
                      Старт
                    </Button>

                    {canResume ? (
                      <Button
                        onClick={handleResumeFight}
                        className={
                          isFullscreen
                            ? 'h-10 gap-1 bg-green-600 px-2 text-sm font-semibold whitespace-nowrap text-white hover:bg-green-700'
                            : 'h-9 gap-1 bg-green-600 px-1.5 text-xs font-semibold whitespace-nowrap text-white hover:bg-green-700'
                        }
                      >
                        <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                        Возобновить
                      </Button>
                    ) : (
                      <Button
                        onClick={handlePauseFight}
                        disabled={!canPause}
                        className={
                          isFullscreen
                            ? 'h-10 gap-1 bg-yellow-600 px-2 text-sm font-semibold text-white hover:bg-yellow-700 disabled:cursor-not-allowed disabled:opacity-40'
                            : 'h-9 gap-1 bg-yellow-600 px-1.5 text-xs font-semibold text-white hover:bg-yellow-700 disabled:cursor-not-allowed disabled:opacity-40'
                        }
                      >
                        <Pause className="h-3.5 w-3.5 shrink-0" />
                        Пауза
                      </Button>
                    )}

                    <Button
                      onClick={() => {
                        void (async () => {
                          if (requestingStop) return;
                          setRequestingStop(true);
                          try {
                            const ok = await handleRequestStop();
                            if (!ok) return;
                            if (isScoreDraw) {
                              fightDesk.setDecisionReason('');
                              setDecisionReasonPreset('');
                              fightDesk.setDecisionOpen(true);
                            } else {
                              setPending({ type: 'stop' });
                            }
                          } finally {
                            setRequestingStop(false);
                          }
                        })();
                      }}
                      disabled={!canStop || requestingStop}
                      className={
                        isFullscreen
                          ? 'h-10 gap-1 bg-red-600 px-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40'
                          : 'h-9 gap-1 bg-red-600 px-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40'
                      }
                    >
                      <Square className="h-3.5 w-3.5 shrink-0" />
                      Стоп
                    </Button>
                  </div>

                  {!isFightRunning && !isFightPaused ? (
                    <div className="mb-1 flex min-h-[1rem] items-center justify-end sm:mb-1.5 sm:min-h-[1.125rem]">
                      {startBlockedReason ? (
                        <p className="max-w-full text-right text-[11px] leading-snug text-muted-foreground sm:whitespace-nowrap sm:text-xs sm:leading-none">
                          {startBlockedReason}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="flex items-center gap-1.5">
                    <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Время
                    </span>
                    <div className="grid min-w-0 flex-1 grid-cols-3 gap-1.5">
                      {(
                        [
                          [
                            { s: -1, label: '-1с' },
                            { s: 1, label: '+1с' },
                          ],
                          [
                            { s: -10, label: '-10с' },
                            { s: 10, label: '+10с' },
                          ],
                          [
                            { s: -60, label: '-1мин' },
                            { s: 60, label: '+1мин' },
                          ],
                        ] as const
                      ).map((pair) => (
                        <div key={pair[0].label} className="flex gap-1">
                          {pair.map((item) => (
                            <Button
                              key={item.label}
                              type="button"
                              onClick={() => handleAddTime(item.s)}
                              disabled={!canEditScores}
                              className={
                                isFullscreen
                                  ? 'h-7 min-w-0 flex-1 bg-gray-700 px-0 text-[11px] font-semibold text-white hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-40'
                                  : 'h-6 min-w-0 flex-1 bg-gray-700 px-0 text-[10px] font-semibold text-white hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-40'
                              }
                            >
                              {item.label}
                            </Button>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 pt-4 sm:px-5 sm:pt-5 lg:overflow-hidden">
        <div className="mx-auto grid max-w-[90rem] grid-cols-1 gap-3 lg:h-full lg:grid-cols-[1fr_auto_1fr] lg:items-stretch">
          <FighterCard
            participant={fight.participant1}
            side="left"
            score={fight.participant1Score ?? 0}
            penalty={fight.participant1Penalty ?? 0}
            isWinner={fight.winner?.id === fight.participant1?.id}
            isLoser={
              fight.status === 'COMPLETED' &&
              Boolean(fight.winner) &&
              fight.winner?.id !== fight.participant1?.id
            }
            opponentSubmission={fight.participant2Submission}
            judgeDecisionReason={fight.judgeDecisionReason}
            canEditScores={canEditScores}
            updatingScores={updatingScores}
            onAdjustScore={(delta) => handleAdjustScore('P1', delta)}
            onAdjustPenalty={(delta) => handleAdjustPenalty('P1', delta)}
            onSurrender={() => {
              void (async () => {
                const ok = await handleRequestStop();
                if (!ok) return;
                setPending({ type: 'surrender', side: 'P1' });
              })();
            }}
            onInjury={() => {
              void (async () => {
                const ok = await handleRequestStop();
                if (!ok) return;
                setPending({ type: 'injury', side: 'P1' });
              })();
            }}
            onDisqualification={() => {
              void (async () => {
                const ok = await handleRequestStop();
                if (!ok) return;
                setPending({ type: 'dq', side: 'P1' });
              })();
            }}
            opponent={fight.participant2}
            largeNames={isFullscreen}
          />

          <div className="flex items-center justify-center px-2 py-1 lg:px-2">
            <span className="text-xl font-extrabold tracking-[0.18em] text-gray-400 dark:text-gray-500 sm:text-2xl lg:text-3xl">
              VS
            </span>
          </div>

          <FighterCard
            participant={fight.participant2}
            side="right"
            score={fight.participant2Score ?? 0}
            penalty={fight.participant2Penalty ?? 0}
            isWinner={fight.winner?.id === fight.participant2?.id}
            isLoser={
              fight.status === 'COMPLETED' &&
              Boolean(fight.winner) &&
              fight.winner?.id !== fight.participant2?.id
            }
            opponentSubmission={fight.participant1Submission}
            judgeDecisionReason={fight.judgeDecisionReason}
            canEditScores={canEditScores}
            updatingScores={updatingScores}
            onAdjustScore={(delta) => handleAdjustScore('P2', delta)}
            onAdjustPenalty={(delta) => handleAdjustPenalty('P2', delta)}
            onSurrender={() => {
              void (async () => {
                const ok = await handleRequestStop();
                if (!ok) return;
                setPending({ type: 'surrender', side: 'P2' });
              })();
            }}
            onInjury={() => {
              void (async () => {
                const ok = await handleRequestStop();
                if (!ok) return;
                setPending({ type: 'injury', side: 'P2' });
              })();
            }}
            onDisqualification={() => {
              void (async () => {
                const ok = await handleRequestStop();
                if (!ok) return;
                setPending({ type: 'dq', side: 'P2' });
              })();
            }}
            opponent={fight.participant1}
            largeNames={isFullscreen}
          />
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pending)}
        onOpenChange={(open) => {
          if (!open && !confirming) {
            if (pending && pending.type !== 'reopen') {
              void handleEnsurePaused();
            }
            setPending(null);
          }
        }}
        title={confirmCopy?.title ?? ''}
        description={confirmCopy?.description}
        cancelLabel={confirmCopy?.cancelLabel}
        confirmLabel={confirmCopy?.confirmLabel ?? 'Подтвердить'}
        confirmPendingLabel="Сохранение..."
        pending={confirming || updatingScores}
        variant="destructive"
        onConfirm={() => void runPending()}
      />

      <Modal
        open={decisionOpen}
        onOpenChange={(open) => {
          setDecisionOpen(open);
          if (!open) {
            fightDesk.setDecisionReason('');
            setDecisionReasonPreset('');
            void handleEnsurePaused();
          }
        }}
        title="Решение судьи"
        description={
          <>
            Ничья по очкам{' '}
            <span className="font-semibold tabular-nums text-foreground">
              {fight.participant1Score ?? 0}:{fight.participant2Score ?? 0}
            </span>
            . Укажите причину и выберите победителя — бой будет завершён.
          </>
        }
        footer={
          <Button
            type="button"
            variant="outline"
            onClick={() => setDecisionOpen(false)}
            disabled={submittingDecision}
          >
            Отмена
          </Button>
        }
      >
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="judge-decision-reason" required>
              Причина решения
            </Label>
            <Select
              value={decisionReasonPreset || undefined}
              onValueChange={(value) => {
                setDecisionReasonPreset(value);
                if (value === JUDGE_DECISION_REASON_OTHER) {
                  fightDesk.setDecisionReason('');
                } else {
                  fightDesk.setDecisionReason(value);
                }
              }}
              disabled={submittingDecision}
            >
              <SelectTrigger
                id="judge-decision-reason"
                className="w-full"
              >
                <SelectValue placeholder="Выберите причину" />
              </SelectTrigger>
              <SelectContent>
                {JUDGE_DECISION_REASON_PRESETS.map((preset) => (
                  <SelectItem key={preset} value={preset}>
                    {preset}
                  </SelectItem>
                ))}
                <SelectItem value={JUDGE_DECISION_REASON_OTHER}>
                  Другое…
                </SelectItem>
              </SelectContent>
            </Select>
            <div className="min-h-9">
              {decisionReasonPreset === JUDGE_DECISION_REASON_OTHER ? (
                <Input
                  value={decisionReason}
                  onChange={(e) => fightDesk.setDecisionReason(e.target.value)}
                  placeholder="Укажите причину"
                  maxLength={255}
                  disabled={submittingDecision}
                  autoFocus
                />
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Победитель</p>
            <div className="grid gap-2">
              <Button
                type="button"
                size="lg"
                className="h-auto justify-start gap-3 whitespace-normal bg-red-600/70 py-3.5 text-left text-white hover:bg-red-600/85 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={
                  submittingDecision ||
                  !fight.participant1 ||
                  !decisionReason.trim()
                }
                onClick={() =>
                  fight.participant1 &&
                  handleSubmitDecision(fight.participant1.id)
                }
              >
                <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className="font-semibold">
                    {fighterName(fight.participant1)}
                  </span>
                  {fight.participant1?.organization ? (
                    <span className="text-xs font-normal text-red-100/80">
                      {fight.participant1.organization}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-lg font-bold tabular-nums">
                  {fight.participant1Score ?? 0}
                </span>
              </Button>
              <Button
                type="button"
                size="lg"
                className="h-auto justify-start gap-3 whitespace-normal bg-blue-600/70 py-3.5 text-left text-white hover:bg-blue-600/85 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={
                  submittingDecision ||
                  !fight.participant2 ||
                  !decisionReason.trim()
                }
                onClick={() =>
                  fight.participant2 &&
                  handleSubmitDecision(fight.participant2.id)
                }
              >
                <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className="font-semibold">
                    {fighterName(fight.participant2)}
                  </span>
                  {fight.participant2?.organization ? (
                    <span className="text-xs font-normal text-blue-100/80">
                      {fight.participant2.organization}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-lg font-bold tabular-nums">
                  {fight.participant2Score ?? 0}
                </span>
              </Button>
            </div>
            {!decisionReason.trim() ? (
              <p className="text-xs text-muted-foreground">
                Сначала выберите причину — затем победителя.
              </p>
            ) : null}
          </div>
        </div>
      </Modal>
    </div>
  );
}
