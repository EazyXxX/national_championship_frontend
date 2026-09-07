'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { isPlatformAdmin, useMe } from '@/entities/user';
import { useEffect, useState, useRef, useCallback } from 'react';
import { type BracketParticipant } from '@/entities/bracket';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Modal } from '@/shared/ui/modal';
import { ConfirmModal } from '@/shared/ui/confirm-modal';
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
  isRunning,
  isPaused,
  pausedAt,
  totalPausedDuration,
}: {
  startTime: string | null | undefined;
  isRunning: boolean;
  isPaused: boolean;
  pausedAt: string | null | undefined;
  totalPausedDuration: number | null | undefined;
}) {
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!startTime) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setElapsed(0);
      return;
    }

    const updateTimer = () => {
      if (isPaused && pausedAt) {
        const start = new Date(startTime).getTime();
        const pause = new Date(pausedAt).getTime();
        const paused = totalPausedDuration || 0;
        const elapsedMs = pause - start - paused * 1000;
        setElapsed(Math.max(0, Math.floor(elapsedMs / 1000)));
      } else if (isRunning) {
        const start = new Date(startTime).getTime();
        const paused = totalPausedDuration || 0;
        const now = Date.now();
        const elapsedMs = now - start - paused * 1000;
        setElapsed(Math.max(0, Math.floor(elapsedMs / 1000)));
      } else {
        setElapsed(0);
      }
    };

    updateTimer();
    intervalRef.current = setInterval(updateTimer, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [startTime, isRunning, isPaused, pausedAt, totalPausedDuration]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex min-w-[8.5rem] flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-5 py-2.5 shadow-sm dark:border-gray-600 dark:bg-gray-900/70 sm:min-w-[10rem]">
      <div className="font-mono text-4xl font-bold leading-none tracking-tight text-[var(--main-red)] sm:text-5xl">
        {formatTime(elapsed)}
      </div>
      <div className="mt-1.5 text-[11px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {isPaused ? 'Пауза' : isRunning ? 'Бой идет' : 'Бой не начат'}
      </div>
    </div>
  );
}

export default function JudgeFightPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFullscreen = searchParams?.get('fullscreen') === '1';
  const eventId = (params?.id as string) || '';
  const fightId = (params?.fightId as string) || '';
  const { me, loading: meLoading } = useMe();

  const user = me;
  const isJudge = Boolean(user?.isJudge);
  const canOperate = isJudge || isPlatformAdmin(user);
  const isAuth = Boolean(user);

  const fightDesk = useFightDesk(fightId, eventId);
  const rootRef = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState<PendingTerminal | null>(null);
  const [confirming, setConfirming] = useState(false);

  const requestFullscreen = useCallback(async () => {
    if (document.fullscreenElement) return;
    await rootRef.current?.requestFullscreen();
  }, []);

  const exitFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) return;
    await document.exitFullscreen();
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      try {
        await requestFullscreen();
      } catch {
        fightDesk.handleToggleFullscreen();
      }
    } else {
      try {
        await exitFullscreen();
      } catch {
        /* ignore */
      }
    }
  }, [requestFullscreen, exitFullscreen, fightDesk]);

  useEffect(() => {
    const onFsChange = () => {
      const isFs = Boolean(document.fullscreenElement);
      const basePath = `/admin/${eventId}/fights/${fightId}`;
      if (isFs && searchParams?.get('fullscreen') !== '1') {
        router.replace(`${basePath}?fullscreen=1`, { scroll: false });
      } else if (!isFs && searchParams?.get('fullscreen') === '1') {
        router.replace(basePath, { scroll: false });
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [eventId, fightId, router, searchParams]);

  useEffect(() => {
    if (isFullscreen && !document.fullscreenElement) {
      requestFullscreen().catch(() => {});
    }
  }, [isFullscreen, requestFullscreen]);

  useEffect(() => {
    if (!meLoading && (!isAuth || !canOperate)) router.push('/');
  }, [meLoading, isAuth, canOperate, router]);

  if (meLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if (!isAuth || !canOperate) return null;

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
    handleStartFight,
    handleStopFight,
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
          'Будет зафиксирован результат по очкам. Если счёт равный — нужно будет выбрать победителя.',
        confirmLabel: 'Завершить',
      };
    }
    if (pending.type === 'reopen') {
      return {
        title: 'Отменить результат боя?',
        description:
          'Победитель будет снят со следующего боя в сетке. Текущий бой вернётся в паузу — можно изменить счёт или исход. Нельзя, если следующий бой уже начат или сыгран.',
        confirmLabel: 'Отменить результат',
      };
    }
    const target = pending.side === 'P1' ? red : blue;
    const winner = pending.side === 'P1' ? blue : red;
    if (pending.type === 'surrender') {
      return {
        title: `Сдача: ${target}?`,
        description: `Бой будет завершён. Победитель — ${winner}.`,
        confirmLabel: 'Подтвердить сдачу',
      };
    }
    if (pending.type === 'injury') {
      return {
        title: `Травма: ${target}?`,
        description: `Бой будет завершён. Победитель — ${winner}.`,
        confirmLabel: 'Подтвердить травму',
      };
    }
    return {
      title: `Дисквалификация: ${target}?`,
      description: `Бой будет завершён. Победитель — ${winner}.`,
      confirmLabel: 'Подтвердить ДК',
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
          : 'flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden bg-gray-50 dark:bg-zinc-900 sm:max-h-[calc(100dvh-3rem)]'
      }
    >
      <header
        className={
          isFullscreen
            ? 'shrink-0 border-b border-gray-200/80 px-3 py-2 dark:border-gray-700/80 sm:px-4'
            : 'shrink-0 border-b border-gray-200 bg-white/80 dark:border-gray-700 dark:bg-gray-800/80'
        }
      >
        <div className={isFullscreen ? '' : 'px-3 py-2.5 sm:px-4'}>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => router.push(`/admin/${eventId}/mats`)}
              variant="ghost"
              size="sm"
              className="h-8 shrink-0 px-2 text-gray-500 dark:text-gray-400"
            >
              <ArrowLeft className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline">К коврам</span>
            </Button>

            {fight.status === 'COMPLETED' && nextFight ? (
              <Button
                onClick={() => router.push(`/admin/${eventId}/fights/${nextFight.id}`)}
                size="sm"
                className="h-8 shrink-0 bg-[var(--main-red)] text-white hover:bg-[var(--main-red)] hover:opacity-90"
              >
                Следующий бой
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : null}

            <p className="min-w-0 flex-1 truncate text-center text-xs text-muted-foreground sm:text-sm">
              {categoryLabel}
              {fight.isFinal ? ' · Финал' : ''}
            </p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleFullscreen}
              className="h-8 shrink-0 gap-1.5 border-gray-300 px-2.5 dark:border-gray-600"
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

          <div className="mt-2.5 grid grid-cols-1 items-center gap-2 lg:grid-cols-[1fr_auto_1fr] lg:gap-3">
            <div className="hidden lg:block" aria-hidden />

            <FightTimer
              startTime={fight.actualStartTime}
              isRunning={isFightRunning}
              isPaused={isFightPaused}
              pausedAt={fight.pausedAt}
              totalPausedDuration={fight.totalPausedDuration}
            />

            <div className="flex justify-center lg:justify-end">
              <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white/70 px-2.5 py-1.5 dark:border-gray-600 dark:bg-gray-900/40">
                <Button
                  onClick={handleStartFight}
                  disabled={!canStart || fight.status === 'COMPLETED'}
                  className="h-9 bg-green-600 px-3.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  title={startBlockedReason ?? undefined}
                >
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  Старт
                </Button>

                {canPause ? (
                  <Button
                    onClick={handlePauseFight}
                    disabled={fight.status === 'COMPLETED'}
                    className="h-9 bg-yellow-600 px-3.5 text-sm font-semibold text-white hover:bg-yellow-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Pause className="mr-1.5 h-3.5 w-3.5" />
                    Пауза
                  </Button>
                ) : null}
                {canResume ? (
                  <Button
                    onClick={handleResumeFight}
                    disabled={fight.status === 'COMPLETED'}
                    className="h-9 bg-green-600 px-3.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <PlayCircle className="mr-1.5 h-3.5 w-3.5" />
                    Возобновить
                  </Button>
                ) : null}

                <Button
                  onClick={() => setPending({ type: 'stop' })}
                  disabled={!canStop || fight.status === 'COMPLETED'}
                  className="h-9 bg-red-600 px-3.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Square className="mr-1.5 h-3.5 w-3.5" />
                  Стоп
                </Button>

                {canUndo ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleUndo()}
                    className="h-9 border-amber-400 px-2.5 text-sm text-amber-800 hover:bg-amber-50 dark:border-amber-600 dark:text-amber-200 dark:hover:bg-amber-950/40"
                    title={`Отменить: ${lastUndoLabel}`}
                  >
                    <Undo2 className="mr-1 h-3.5 w-3.5" />
                    Отменить
                  </Button>
                ) : null}

                {canReopen ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPending({ type: 'reopen' })}
                    disabled={updatingScores}
                    className="h-9 border-orange-400 px-2.5 text-sm text-orange-800 hover:bg-orange-50 dark:border-orange-600 dark:text-orange-200 dark:hover:bg-orange-950/40"
                  >
                    <RotateCcw className="mr-1 h-3.5 w-3.5" />
                    Отменить результат
                  </Button>
                ) : null}

                <div className="flex items-center gap-1 border-l border-gray-200 pl-1.5 dark:border-gray-600">
                  {[
                    { s: 1, label: '+1с' },
                    { s: 10, label: '+10с' },
                    { s: 60, label: '+1мин' },
                  ].map((item) => (
                    <Button
                      key={item.s}
                      type="button"
                      onClick={() => handleAddTime(item.s)}
                      disabled={!canEditScores}
                      variant="outline"
                      size="sm"
                      className="h-8 border-gray-300 px-2 text-xs font-medium dark:border-gray-600"
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {startBlockedReason ? (
            <p className="mt-1.5 text-center text-xs text-amber-700 dark:text-amber-300">
              {startBlockedReason}
            </p>
          ) : null}
          {canReopen ? (
            <p className="mt-1.5 text-center text-xs text-muted-foreground">
              Можно снять результат и исправить счёт, если следующий бой ещё не
              начат.
            </p>
          ) : null}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-hidden px-3 py-3 sm:px-4">
        <div className="mx-auto grid h-full max-w-[90rem] grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_1fr] lg:items-stretch">
          <FighterCard
            participant={fight.participant1}
            side="left"
            score={fight.participant1Score ?? 0}
            penalty={fight.participant1Penalty ?? 0}
            isWinner={fight.winner?.id === fight.participant1?.id}
            opponentSubmission={fight.participant2Submission}
            judgeDecisionReason={fight.judgeDecisionReason}
            canEditScores={canEditScores}
            updatingScores={updatingScores}
            onAdjustScore={(delta) => handleAdjustScore('P1', delta)}
            onAdjustPenalty={(delta) => handleAdjustPenalty('P1', delta)}
            onSurrender={() => setPending({ type: 'surrender', side: 'P1' })}
            onInjury={() => setPending({ type: 'injury', side: 'P1' })}
            onDisqualification={() => setPending({ type: 'dq', side: 'P1' })}
            opponent={fight.participant2}
            largeNames={isFullscreen}
          />

          <div className="flex items-center justify-center py-1 lg:px-1">
            <span className="text-sm font-bold tracking-[0.2em] text-gray-400 dark:text-gray-500 lg:text-base">
              VS
            </span>
          </div>

          <FighterCard
            participant={fight.participant2}
            side="right"
            score={fight.participant2Score ?? 0}
            penalty={fight.participant2Penalty ?? 0}
            isWinner={fight.winner?.id === fight.participant2?.id}
            opponentSubmission={fight.participant1Submission}
            judgeDecisionReason={fight.judgeDecisionReason}
            canEditScores={canEditScores}
            updatingScores={updatingScores}
            onAdjustScore={(delta) => handleAdjustScore('P2', delta)}
            onAdjustPenalty={(delta) => handleAdjustPenalty('P2', delta)}
            onSurrender={() => setPending({ type: 'surrender', side: 'P2' })}
            onInjury={() => setPending({ type: 'injury', side: 'P2' })}
            onDisqualification={() => setPending({ type: 'dq', side: 'P2' })}
            opponent={fight.participant1}
            largeNames={isFullscreen}
          />
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pending)}
        onOpenChange={(open) => {
          if (!open && !confirming) setPending(null);
        }}
        title={confirmCopy?.title ?? ''}
        description={confirmCopy?.description}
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
          if (!open) fightDesk.setDecisionReason('');
        }}
        title="Решение судьи"
        description="Выберите победителя. Бой будет сразу завершён."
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
          <div className="grid gap-2">
            <Button
              type="button"
              size="lg"
              className="h-auto justify-start whitespace-normal bg-red-600 py-3 text-left text-white hover:bg-red-700"
              disabled={submittingDecision || !fight.participant1}
              onClick={() =>
                fight.participant1 && handleSubmitDecision(fight.participant1.id)
              }
            >
              {fighterName(fight.participant1)}
            </Button>
            <Button
              type="button"
              size="lg"
              className="h-auto justify-start whitespace-normal bg-blue-600 py-3 text-left text-white hover:bg-blue-700"
              disabled={submittingDecision || !fight.participant2}
              onClick={() =>
                fight.participant2 && handleSubmitDecision(fight.participant2.id)
              }
            >
              {fighterName(fight.participant2)}
            </Button>
          </div>
          <Input
            value={decisionReason}
            onChange={(e) => fightDesk.setDecisionReason(e.target.value)}
            placeholder="Причина (необязательно)"
            maxLength={255}
            disabled={submittingDecision}
          />
        </div>
      </Modal>
    </div>
  );
}
