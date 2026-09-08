import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { notify } from '@/shared/ui/notify';
import { ApiError } from '@/shared/api/http';
import {
  adjustFightPausedDuration,
  completeFight as completeFightApi,
  pauseFight as pauseFightApi,
  reopenFight as reopenFightApi,
  resumeFight as resumeFightApi,
  startFight as startFightApi,
  submitFightDecision as submitFightDecisionApi,
  updateFightScores as updateFightScoresApi,
  useEventFights,
  useFight,
} from '@/entities/bracket';

export type SideKey = 'P1' | 'P2';

type ScoreSnapshot = {
  participant1Score: number;
  participant2Score: number;
  participant1Penalty: number;
  participant2Penalty: number;
  participant1Submission: boolean;
  participant2Submission: boolean;
  label: string;
};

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
  canUndo: boolean;
  lastUndoLabel: string | null;
  canReopen: boolean;
  /** Счёт равный — после Стоп сразу модалка решения судьи. */
  isScoreDraw: boolean;
  handleStartFight: () => Promise<void>;
  handleStopFight: () => Promise<void>;
  /** Пауза (если бой идёт) перед модалкой завершения. */
  handleRequestStop: () => Promise<boolean>;
  handleSubmitDecision: (winnerId: string) => Promise<void>;
  handleAddTime: (seconds: number) => Promise<void>;
  handlePauseFight: () => Promise<void>;
  handleResumeFight: () => Promise<void>;
  handleAdjustScore: (participant: SideKey, delta: number) => Promise<void>;
  handleSurrender: (participant: SideKey) => Promise<void>;
  handleInjury: (injured: SideKey) => Promise<void>;
  handleDisqualification: (offender: SideKey) => Promise<void>;
  handleAdjustPenalty: (participant: SideKey, delta: number) => Promise<void>;
  handleUndo: () => Promise<void>;
  handleReopen: () => Promise<void>;
  handleToggleFullscreen: () => void;
  setDecisionOpen: (open: boolean) => void;
  setDecisionReason: (reason: string) => void;
};

function sideLabel(side: SideKey) {
  return side === 'P1' ? 'красному' : 'синему';
}

function getErrorMessage(err: unknown) {
  return err instanceof ApiError
    ? err.message
    : err instanceof Error
      ? err.message
      : 'Неизвестная ошибка';
}

export function useFightDesk(fightId: string, eventId: string): UseFightDesk {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFullscreen = searchParams?.get('fullscreen') === '1';

  const [updatingScores, setUpdatingScores] = useState(false);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decisionReason, setDecisionReason] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [undoStack, setUndoStack] = useState<ScoreSnapshot[]>([]);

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

  useEffect(() => {
    setUndoStack([]);
  }, [fightId]);

  useEffect(() => {
    if (isFightCompleted) setUndoStack([]);
  }, [isFightCompleted]);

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

  const bracketId = fight?.bracketId;
  const { data: bracketFights } = useEventFights(
    eventId,
    { bracketId },
    {
      enabled: Boolean(eventId && bracketId && isFightCompleted),
      refetchInterval: isFightCompleted ? 3000 : false,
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

  /** Next bracket fight already started/finished → reopen would break the grid. */
  const reopenBlockedByDownstream = useMemo(() => {
    if (!fight?.winner?.id || !bracketFights) return false;
    const winnerId = fight.winner.id;
    return bracketFights.some(
      (f) =>
        f.id !== fightId &&
        f.round > fight.round &&
        (f.participant1?.id === winnerId || f.participant2?.id === winnerId) &&
        (f.status === 'IN_PROGRESS' ||
          f.status === 'PAUSED' ||
          f.status === 'COMPLETED'),
    );
  }, [bracketFights, fight, fightId]);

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

  const pushUndo = useCallback(
    (label: string) => {
      if (!fight) return;
      setUndoStack((prev) => [
        ...prev,
        {
          participant1Score: fight.participant1Score ?? 0,
          participant2Score: fight.participant2Score ?? 0,
          participant1Penalty: fight.participant1Penalty ?? 0,
          participant2Penalty: fight.participant2Penalty ?? 0,
          participant1Submission: Boolean(fight.participant1Submission),
          participant2Submission: Boolean(fight.participant2Submission),
          label,
        },
      ]);
    },
    [fight],
  );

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
      setUndoStack([]);
      notify.success('Бой начат');
    } catch (err: unknown) {
      notify.error('Ошибка при запуске боя', { description: getErrorMessage(err) });
    }
  }, [fightId, otherLiveOnMat]);

  const handleStopFight = useCallback(async () => {
    try {
      await completeFightApi(fightId);
      setUndoStack([]);
      notify.success('Бой завершен');
    } catch (err: unknown) {
      const message = getErrorMessage(err);
      // Ничью обрабатываем на клиенте до вызова API; этот путь — запасной.
      if (message.includes('Ничья')) {
        setDecisionReason('');
        setDecisionOpen(true);
        return;
      }
      notify.error('Ошибка при завершении боя', {
        description: message,
      });
      throw err;
    }
  }, [fightId]);

  const isScoreDraw = Boolean(
    fight &&
      (fight.participant1Score ?? 0) === (fight.participant2Score ?? 0),
  );

  const handleRequestStop = useCallback(async () => {
    if (fight?.status === 'IN_PROGRESS') {
      try {
        await pauseFightApi(fightId);
      } catch (err: unknown) {
        notify.error('Ошибка при постановке на паузу', {
          description: getErrorMessage(err),
        });
        return false;
      }
    }
    return true;
  }, [fight?.status, fightId]);

  const handleSubmitDecision = useCallback(async (winnerId: string) => {
    const reason = decisionReason.trim();
    if (!reason) {
      notify.error('Укажите причину решения');
      return;
    }
    setSubmittingDecision(true);
    try {
      await submitFightDecisionApi(fightId, {
        winnerId,
        reason,
      });
      setDecisionOpen(false);
      setDecisionReason('');
      setUndoStack([]);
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
      const abs = Math.abs(seconds);
      const amount =
        abs >= 60 ? `${Math.floor(abs / 60)} мин` : `${abs} с`;
      notify.success(seconds >= 0 ? `Добавлено ${amount}` : `Убрано ${amount}`);
    } catch (err: unknown) {
      notify.error('Ошибка при изменении времени', {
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

  const handleAdjustScore = useCallback(async (participant: SideKey, delta: number) => {
    if (!fight) return;
    const currentP1 = fight.participant1Score ?? 0;
    const currentP2 = fight.participant2Score ?? 0;
    const nextP1 = participant === 'P1' ? Math.max(0, currentP1 + delta) : currentP1;
    const nextP2 = participant === 'P2' ? Math.max(0, currentP2 + delta) : currentP2;
    if (nextP1 === currentP1 && nextP2 === currentP2) return;

    const sign = delta > 0 ? '+' : '';
    pushUndo(`${sign}${delta} ${sideLabel(participant)}`);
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
      setUndoStack((prev) => prev.slice(0, -1));
      notify.error('Ошибка при обновлении очков', {
        description: getErrorMessage(err),
      });
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId, pushUndo]);

  const handleSurrender = useCallback(async (participant: SideKey) => {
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
      setUndoStack([]);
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
    loser: SideKey,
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
      setUndoStack([]);
      notify.success(successMessage);
    } catch (err: unknown) {
      notify.error(errorTitle, {
        description: getErrorMessage(err),
      });
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId]);

  const handleInjury = useCallback((injured: SideKey) =>
    handleAwardOpponent(
      injured,
      'Травма',
      'Бой завершен: травма',
      'Не удалось зафиксировать травму',
    ), [handleAwardOpponent]);

  const handleDisqualification = useCallback((offender: SideKey) =>
    handleAwardOpponent(
      offender,
      'Дисквалификация',
      'Бой завершен: дисквалификация',
      'Не удалось зафиксировать дисквалификацию',
    ), [handleAwardOpponent]);

  const handleAdjustPenalty = useCallback(async (
    participant: SideKey,
    delta: number,
  ) => {
    if (!fight) return;
    const currentPen1 = fight.participant1Penalty ?? 0;
    const currentPen2 = fight.participant2Penalty ?? 0;
    const nextPen1 =
      participant === 'P1' ? Math.max(0, currentPen1 + delta) : currentPen1;
    const nextPen2 =
      participant === 'P2' ? Math.max(0, currentPen2 + delta) : currentPen2;
    if (nextPen1 === currentPen1 && nextPen2 === currentPen2) return;

    const sign = delta > 0 ? '+' : '';
    pushUndo(`Пен ${sign}${delta} ${sideLabel(participant)}`);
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
      setUndoStack((prev) => prev.slice(0, -1));
      notify.error('Ошибка при обновлении пенальти', {
        description: getErrorMessage(err),
      });
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId, pushUndo]);

  const handleUndo = useCallback(async () => {
    if (!fight || undoStack.length === 0) return;
    const snapshot = undoStack[undoStack.length - 1];
    setUpdatingScores(true);
    try {
      await updateFightScoresApi(fightId, {
        participant1Score: snapshot.participant1Score,
        participant2Score: snapshot.participant2Score,
        participant1Penalty: snapshot.participant1Penalty,
        participant2Penalty: snapshot.participant2Penalty,
        participant1Submission: snapshot.participant1Submission,
        participant2Submission: snapshot.participant2Submission,
      });
      setUndoStack((prev) => prev.slice(0, -1));
      notify.success(`Отменено: ${snapshot.label}`);
    } catch (err: unknown) {
      notify.error('Не удалось отменить действие', {
        description: getErrorMessage(err),
      });
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId, undoStack]);

  const handleReopen = useCallback(async () => {
    setUpdatingScores(true);
    try {
      await reopenFightApi(fightId);
      setUndoStack([]);
      notify.success('Результат отменён — можно изменить счёт или исход');
    } catch (err: unknown) {
      notify.error('Не удалось отменить результат', {
        description: getErrorMessage(err),
      });
      throw err;
    } finally {
      setUpdatingScores(false);
    }
  }, [fightId]);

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
  const canUndo = canEditScores && undoStack.length > 0 && !updatingScores;
  const lastUndoLabel = undoStack.length > 0 ? undoStack[undoStack.length - 1].label : null;
  const canReopen =
    isFightCompleted && !fight?.isBye && !reopenBlockedByDownstream;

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
    canUndo,
    lastUndoLabel,
    canReopen,
    isScoreDraw,
    handleStartFight,
    handleStopFight,
    handleRequestStop,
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
    handleToggleFullscreen,
    setDecisionOpen,
    setDecisionReason,
  };
}
