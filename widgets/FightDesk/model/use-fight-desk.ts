import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { notify } from '@/shared/ui/notify';
import { ApiError } from '@/shared/api/http';
import {
  adjustFightPausedDuration,
  completeFight as completeFightApi,
  pauseFight as pauseFightApi,
  resumeFight as resumeFightApi,
  startFight as startFightApi,
  submitFightDecision as submitFightDecisionApi,
  updateFightScores as updateFightScoresApi,
  useEventFights,
  useFight,
} from '@/entities/bracket';

export type UseFightDesk = {
  fight: ReturnType<typeof useFight>['data'];
  loading: boolean;
  error: ReturnType<typeof useFight>['error'];
  nextFight: { id: string; scheduledTime: string | null; round: number; position: number; status: string } | null;
  categoryLabel: string;
  updatingScores: boolean;
  decisionOpen: boolean;
  decisionReason: string;
  submittingDecision: boolean;
  isFightRunning: boolean;
  isFightPaused: boolean;
  canStart: boolean;
  /** Почему нельзя стартовать (если canStart = false и бой ещё SCHEDULED). */
  startBlockedReason: string | null;
  canStop: boolean;
  canPause: boolean;
  canResume: boolean;
  canEditScores: boolean;
  handleStartFight: () => Promise<void>;
  handleStopFight: () => Promise<void>;
  handleSubmitDecision: (winnerId: string) => Promise<void>;
  handleAddTime: (seconds: number) => Promise<void>;
  handlePauseFight: () => Promise<void>;
  handleResumeFight: () => Promise<void>;
  handleAdjustScore: (participant: 'P1' | 'P2', delta: number) => Promise<void>;
  handleSurrender: (participant: 'P1' | 'P2') => Promise<void>;
  handleInjury: (injured: 'P1' | 'P2') => void;
  handleDisqualification: (offender: 'P1' | 'P2') => void;
  handleAdjustPenalty: (participant: 'P1' | 'P2', delta: number) => Promise<void>;
  handleToggleFullscreen: () => void;
  setDecisionOpen: (open: boolean) => void;
  setDecisionReason: (reason: string) => void;
};

export function useFightDesk(fightId: string, eventId: string): UseFightDesk {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFullscreen = searchParams?.get('fullscreen') === '1';

  const [updatingScores, setUpdatingScores] = useState(false);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decisionReason, setDecisionReason] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);

  const {
    data: fight,
    loading,
    error,
  } = useFight(fightId, {
    enabled: Boolean(fightId),
    refetchInterval: Boolean(fightId) ? 1000 : false,
  });

  const isFightCompleted = fight?.status === 'COMPLETED';
  const fightStatus = fight?.status ?? '';
  const matId = fight?.mat?.id;
  const needsMatOccupancyCheck = fightStatus === 'SCHEDULED';

  const { data: matFights } = useEventFights(
    eventId,
    { matId },
    {
      enabled: Boolean(
        eventId && matId && (isFightCompleted || needsMatOccupancyCheck),
      ),
      refetchInterval: needsMatOccupancyCheck ? 2000 : false,
    },
  );

  const nextFight = useMemo(() => {
    if (!matFights) return null;
    const upcoming = matFights
      .filter(
        (f) =>
          f.id !== fightId &&
          (f.status === 'SCHEDULED' ||
            f.status === 'IN_PROGRESS' ||
            f.status === 'PAUSED'),
      )
      .sort((a, b) => {
        const ta = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
        const tb = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
        return ta - tb || a.round - b.round || a.position - b.position;
      });
    return upcoming[0] ?? null;
  }, [matFights, fightId]);

  const otherLiveOnMat = useMemo(() => {
    if (!matFights || !needsMatOccupancyCheck) return null;
    return (
      matFights.find(
        (item) =>
          item.id !== fightId &&
          (item.status === 'IN_PROGRESS' || item.status === 'PAUSED'),
      ) ?? null
    );
  }, [matFights, fightId, needsMatOccupancyCheck]);

  const startBlockedReason = otherLiveOnMat
    ? 'На этом ковре уже идёт другой бой. Дождитесь его завершения.'
    : null;

  const categoryLabel = useMemo(() => {
    const wc = fight?.bracket?.weightCategory;
    if (!wc) return 'Категория не указана';
    return `${wc.discipline?.displayName || ''} • ${wc.ageGroup?.name || ''} • ${wc.label || ''} кг`;
  }, [fight?.bracket?.weightCategory]);

  const getErrorMessage = (err: unknown) =>
    err instanceof ApiError
      ? err.message
      : err instanceof Error
        ? err.message
        : 'Неизвестная ошибка';

  const handleStartFight = useCallback(async () => {
    if (otherLiveOnMat) {
      notify.error('Нельзя начать бой', {
        description:
          'На этом ковре уже идёт другой бой. Дождитесь его завершения.',
      });
      return;
    }
    try {
      await startFightApi(fightId);
      notify.success('Бой начат');
    } catch (err: unknown) {
      notify.error('Ошибка при запуске боя', { description: getErrorMessage(err) });
    }
  }, [fightId, otherLiveOnMat]);

  const handleStopFight = useCallback(async () => {
    try {
      await completeFightApi(fightId);
      notify.success('Бой завершен');
    } catch (err: unknown) {
      const message = getErrorMessage(err);
      if (message.includes('Ничья')) {
        setDecisionReason('');
        setDecisionOpen(true);
        return;
      }
      notify.error('Ошибка при завершении боя', {
        description: message,
      });
    }
  }, [fightId]);

  const handleSubmitDecision = useCallback(async (winnerId: string) => {
    setSubmittingDecision(true);
    try {
      const reason = decisionReason.trim();
      await submitFightDecisionApi(fightId, {
        winnerId,
        ...(reason ? { reason } : {}),
      });
      setDecisionOpen(false);
      setDecisionReason('');
      notify.success('Бой завершен: решение судьи');
    } catch (err: unknown) {
      notify.error('Не удалось вынести решение', {
        description: getErrorMessage(err),
      });
    } finally {
      setSubmittingDecision(false);
    }
  }, [fightId, decisionReason]);

  const handleAddTime = useCallback(async (seconds: number) => {
    try {
      await adjustFightPausedDuration(fightId, seconds);
      notify.success(
        seconds >= 60
          ? `Добавлено ${Math.floor(seconds / 60)} мин`
          : `Добавлено ${seconds} с`,
      );
    } catch (err: unknown) {
      notify.error('Ошибка при добавлении времени', {
        description: getErrorMessage(err),
      });
    }
  }, [fightId]);

  const handlePauseFight = useCallback(async () => {
    try {
      await pauseFightApi(fightId);
      notify.success('Бой поставлен на паузу');
    } catch (err: unknown) {
      notify.error('Ошибка при постановке на паузу', {
        description: getErrorMessage(err),
      });
    }
  }, [fightId]);

  const handleResumeFight = useCallback(async () => {
    try {
      await resumeFightApi(fightId);
      notify.success('Бой возобновлен');
    } catch (err: unknown) {
      notify.error('Ошибка при возобновлении боя', {
        description: getErrorMessage(err),
      });
    }
  }, [fightId]);

  const handleAdjustScore = useCallback(async (participant: 'P1' | 'P2', delta: number) => {
    if (!fight) return;
    const currentP1 = fight.participant1Score ?? 0;
    const currentP2 = fight.participant2Score ?? 0;
    const nextP1 = participant === 'P1' ? Math.max(0, currentP1 + delta) : currentP1;
    const nextP2 = participant === 'P2' ? Math.max(0, currentP2 + delta) : currentP2;
    setUpdatingScores(true);
    try {
      await updateFightScoresApi(fightId, {
          participant1Score: nextP1,
          participant2Score: nextP2,
          participant1Penalty: fight.participant1Penalty ?? 0,
          participant2Penalty: fight.participant2Penalty ?? 0,
          participant1Submission: fight.participant1Submission,
          participant2Submission: fight.participant2Submission,
        });
    } catch (err: unknown) {
      notify.error('Ошибка при обновлении очков', {
        description: getErrorMessage(err),
      });
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId]);

  const handleSurrender = useCallback(async (participant: 'P1' | 'P2') => {
    if (!fight) return;
    setUpdatingScores(true);
    try {
      await updateFightScoresApi(fightId, {
        participant1Score: fight.participant1Score ?? 0,
        participant2Score: fight.participant2Score ?? 0,
        participant1Penalty: fight.participant1Penalty ?? 0,
        participant2Penalty: fight.participant2Penalty ?? 0,
        participant1Submission: participant === 'P2',
        participant2Submission: participant === 'P1',
      });
      await completeFightApi(fightId);
      notify.success('Бой завершен: сдача');
    } catch (err: unknown) {
      notify.error('Не удалось зафиксировать сдачу', {
        description: getErrorMessage(err),
      });
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId]);

  const handleAwardOpponent = useCallback(async (
    loser: 'P1' | 'P2',
    reason: string,
    successMessage: string,
    errorTitle: string,
  ) => {
    if (!fight?.participant1 || !fight.participant2) return;
    const winnerId =
      loser === 'P1' ? fight.participant2.id : fight.participant1.id;
    setUpdatingScores(true);
    try {
      await submitFightDecisionApi(fightId, { winnerId, reason });
      notify.success(successMessage);
    } catch (err: unknown) {
      notify.error(errorTitle, {
        description: getErrorMessage(err),
      });
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId]);

  const handleInjury = useCallback((injured: 'P1' | 'P2') =>
    handleAwardOpponent(
      injured,
      'Травма',
      'Бой завершен: травма',
      'Не удалось зафиксировать травму',
    ), [handleAwardOpponent]);

  const handleDisqualification = useCallback((offender: 'P1' | 'P2') =>
    handleAwardOpponent(
      offender,
      'Дисквалификация',
      'Бой завершен: дисквалификация',
      'Не удалось зафиксировать дисквалификацию',
    ), [handleAwardOpponent]);

  const handleAdjustPenalty = useCallback(async (
    participant: 'P1' | 'P2',
    delta: number,
  ) => {
    if (!fight) return;
    const currentPen1 = fight.participant1Penalty ?? 0;
    const currentPen2 = fight.participant2Penalty ?? 0;
    const nextPen1 =
      participant === 'P1' ? Math.max(0, currentPen1 + delta) : currentPen1;
    const nextPen2 =
      participant === 'P2' ? Math.max(0, currentPen2 + delta) : currentPen2;
    setUpdatingScores(true);
    try {
      await updateFightScoresApi(fightId, {
          participant1Score: fight.participant1Score ?? 0,
          participant2Score: fight.participant2Score ?? 0,
          participant1Penalty: nextPen1,
          participant2Penalty: nextPen2,
          participant1Submission: fight.participant1Submission,
          participant2Submission: fight.participant2Submission,
        });
    } catch (err: unknown) {
      notify.error('Ошибка при обновлении пенальти', {
        description: getErrorMessage(err),
      });
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId]);

  const handleToggleFullscreen = useCallback(() => {
    const basePath = `/admin/${eventId}/fights/${fightId}`;
    if (isFullscreen) router.push(basePath);
    else router.push(`${basePath}?fullscreen=1`);
  }, [eventId, fightId, isFullscreen, router]);

  const isFightRunning = fightStatus === 'IN_PROGRESS';
  const isFightPaused = fightStatus === 'PAUSED';
  const canStart = fightStatus === 'SCHEDULED' && !otherLiveOnMat;
  const canStop = isFightRunning || isFightPaused;
  const canPause = isFightRunning;
  const canResume = isFightPaused;
  const canEditScores = isFightRunning || isFightPaused;

  return {
    fight,
    loading,
    error,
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
    handleToggleFullscreen,
    setDecisionOpen,
    setDecisionReason,
  };
}
