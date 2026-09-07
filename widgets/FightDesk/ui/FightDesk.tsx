'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { isPlatformAdmin, useMe } from '@/entities/user';
import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import {
  useFight,
  type BracketParticipant,
} from '@/entities/bracket';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Modal } from '@/shared/ui/modal';
import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  Play,
  Square,
  Trophy,
  Pause,
  PlayCircle,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { FighterCard } from './fighter-card';
import { useFightDesk } from '@/widgets/FightDesk/model/use-fight-desk';

function fighterName(p: Pick<BracketParticipant, 'firstName' | 'lastName' | 'middleName'> | null) {
  if (!p) return 'Участник';
  return `${p.lastName} ${p.firstName}${p.middleName ? ` ${p.middleName}` : ''}`;
}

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
    <div className="text-center">
      <div className="text-6xl font-bold font-mono text-[var(--main-red)] dark:text-[var(--main-red)] mb-2">
        {formatTime(elapsed)}
      </div>
      <div className="text-sm text-gray-600 dark:text-gray-400">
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

  const requestFullscreen = useCallback(async () => {
    if (document.fullscreenElement) return;
    await rootRef.current?.requestFullscreen();
  }, [rootRef]);

  const exitFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) return;
    await document.exitFullscreen();
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      try {
        await requestFullscreen();
      } catch {
        // Fullscreen API недоступен (заблокирован браузером или не поддерживается) —
        // переключаемся на URL-режим (?fullscreen=1), чтобы экран судьи всё равно
        // развернулся без рамок страницы.
        fightDesk.handleToggleFullscreen();
      }
    } else {
      try {
        await exitFullscreen();
      } catch {
        // Игнорируем: реальное состояние fullscreen обновит fullscreenchange.
      }
    }
  }, [requestFullscreen, exitFullscreen, fightDesk]);

  // Синхронизируем query-параметр с реальным состоянием Fullscreen API.
  // Используем router.replace (не push), чтобы не создавать лишних записей истории
  // и чтобы навигация не пересоздавала DOM полноэкранного элемента.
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

  // Прямое открытие страницы с ?fullscreen=1 (например, перезагрузка во время боя) —
  // возвращаем браузер в реальный полноэкранный режим, не трогая URL.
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
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if (!isAuth || !canOperate) return null;

  if (fightDesk.loading && !fightDesk.fight) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if ((fightDesk.error && !fightDesk.fight) || !fightDesk.fight) {
    return (
      <div>
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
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
          <ArrowLeft className="w-4 h-4 mr-2" />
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
    setDecisionOpen,
  } = fightDesk;

  return (
    <div
      ref={rootRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-gray-50 dark:bg-zinc-900 overflow-auto'
          : 'min-h-screen bg-gray-50 dark:bg-zinc-900'
      }
    >
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm sticky top-0 z-10">
        <div className="py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={() => router.push(`/admin/${eventId}/mats`)}
                variant="ghost"
                size="sm"
                className="text-gray-600 dark:text-gray-400"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                К коврам
              </Button>
              <Button
                onClick={() => nextFight && router.push(`/admin/${eventId}/fights/${nextFight.id}`)}
                size="sm"
                disabled={fight.status !== 'COMPLETED' || !nextFight}
                className="bg-[var(--main-red)] text-white hover:bg-[var(--main-red)] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Следующий бой
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
            <div className="text-center sm:flex-1 sm:px-2">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white sm:text-lg sm:mb-1">
                {categoryLabel}
              </h2>
              {fight.isFinal && (
                <span className="inline-block px-3 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 rounded-full text-xs font-medium">
                  Финал
                </span>
              )}
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={toggleFullscreen}
                className="border-gray-300 dark:border-gray-600"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
                <span className="sr-only">
                  {isFullscreen ? 'Выйти из полноэкранного режима' : 'Открыть в полноэкранном режиме'}
                </span>
              </Button>
            </div>
          </div>

          <div className="flex flex-col items-stretch gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1 self-center lg:self-start">
              <FightTimer
                startTime={fight.actualStartTime}
                isRunning={isFightRunning}
                isPaused={isFightPaused}
                pausedAt={fight.pausedAt}
                totalPausedDuration={fight.totalPausedDuration}
              />
            </div>

            <div className="flex flex-col items-center gap-1 lg:items-end">
              <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-end">
              <Button
                onClick={handleStartFight}
                disabled={!canStart || fight.status === 'COMPLETED'}
                className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed text-base px-6 py-3 h-12"
                size="lg"
                title={startBlockedReason ?? undefined}
              >
                <Play className="w-5 h-5 mr-2" />
                Старт
              </Button>

              {(canPause || canResume) && (
                <>
                  {canPause && (
                    <Button
                      onClick={handlePauseFight}
                      disabled={fight.status === 'COMPLETED'}
                      className="bg-yellow-600 hover:bg-yellow-700 text-white disabled:opacity-50 disabled:cursor-not-allowed min-w-[10.5rem] text-base px-6 py-3 h-12"
                      size="lg"
                    >
                      <Pause className="w-5 h-5 mr-2" />
                      Пауза
                    </Button>
                  )}
                  {canResume && (
                    <Button
                      onClick={handleResumeFight}
                      disabled={fight.status === 'COMPLETED'}
                      className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed min-w-[10.5rem] text-base px-6 py-3 h-12"
                      size="lg"
                    >
                      <PlayCircle className="w-5 h-5 mr-2" />
                      Возобновить
                    </Button>
                  )}
                </>
              )}

              <Button
                onClick={handleStopFight}
                disabled={!canStop || fight.status === 'COMPLETED'}
                className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed text-base px-6 py-3 h-12"
                size="lg"
              >
                <Square className="w-5 h-5 mr-2" />
                Стоп
              </Button>

              <div className="flex flex-col gap-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 px-3 py-2">
                <span className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400 text-center">Время</span>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    onClick={() => handleAddTime(1)}
                    disabled={!canEditScores}
                    variant="outline"
                    size="sm"
                    className="h-10 min-w-[3rem] px-3 text-sm border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  >
                    +1с
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleAddTime(10)}
                    disabled={!canEditScores}
                    variant="outline"
                    size="sm"
                    className="h-10 min-w-[3rem] px-3 text-sm border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  >
                    +10с
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleAddTime(60)}
                    disabled={!canEditScores}
                    variant="outline"
                    size="sm"
                    className="h-10 min-w-[3rem] px-3 text-sm border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  >
                    +1мин
                  </Button>
                </div>
              </div>
              </div>
              {startBlockedReason ? (
                <p className="max-w-md text-center text-xs text-amber-700 dark:text-amber-300 lg:text-right">
                  {startBlockedReason}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="py-8">
        <div className="flex flex-col xl:flex-row items-stretch gap-6 max-w-7xl mx-auto px-4">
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
            onSurrender={() => handleSurrender('P1')}
            onInjury={() => handleInjury('P1')}
            onDisqualification={() => handleDisqualification('P1')}
            opponent={fight.participant2}
          />

          <div className="flex items-center justify-center xl:flex-col gap-2">
            <span className="text-3xl font-bold text-gray-400 dark:text-gray-500">VS</span>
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
            onSurrender={() => handleSurrender('P2')}
            onInjury={() => handleInjury('P2')}
            onDisqualification={() => handleDisqualification('P2')}
            opponent={fight.participant1}
          />
        </div>
      </div>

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
