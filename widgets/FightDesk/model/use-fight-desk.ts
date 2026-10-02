import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { notify } from "@/shared/ui/notify";
import { ApiError } from "@/shared/api/http";
import { notifyApiError } from "@/shared/api/notifyError";
import { eventLockHeadline, useEventLocked } from "@/entities/event";
import {
  adjustFightPausedDuration,
  completeFight as completeFightApi,
  isLiveStatus,
  isLiveFight,
  pauseFight as pauseFightApi,
  reopenFight as reopenFightApi,
  resumeFight as resumeFightApi,
  selectNextFightOnMat,
  startFight as startFightApi,
  submitFightDecision as submitFightDecisionApi,
  updateFightScores as updateFightScoresApi,
  useEventFights,
  useFight,
  useJudgeEventAccess,
  type FightDto,
} from "@/entities/bracket";

export type SideKey = "P1" | "P2";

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
  fight: ReturnType<typeof useFight>["data"];
  loading: boolean;
  error: ReturnType<typeof useFight>["error"];
  /** Перезапрос боя (кнопка «Повторить» на экране ошибки). */
  refetchFight: ReturnType<typeof useFight>["refetch"];
  nextFight: {
    id: string;
    scheduledTime: string | null;
    round: number;
    position: number;
    status: string;
  } | null;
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
  /** Соревнование завершено — пульт боя только для чтения. */
  eventLocked: boolean;
  /** Короткая причина блокировки («Соревнование завершено»). */
  eventLockedLabel: string;
  eventLockedReason: string;
  /** Соревнование ещё не началось — вести бой пока нельзя. */
  eventNotStarted: boolean;
  /** Короткая подпись («Соревнование ещё не начато»). */
  eventNotStartedLabel: string;
  /** Полная причина для баннера и кнопки «Старт». */
  eventNotStartedReason: string;
  /** Бой ведёт другой судья — причина, по которой пульт только для чтения. */
  foreignJudgeReason: string | null;
  /** То же короткой строкой для тесной шапки телефона. */
  foreignJudgeLabel: string | null;
  /** Счёт равный — после Стоп сразу модалка решения судьи. */
  isScoreDraw: boolean;
  handleStartFight: () => Promise<void>;
  handleStopFight: () => Promise<void>;
  /** Пауза (если бой идёт) перед модалкой завершения. */
  handleRequestStop: () => Promise<boolean>;
  /** После «Отмена» в стоп-флоу — убедиться, что бой остаётся на паузе. */
  handleEnsurePaused: () => Promise<void>;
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
  return side === "P1" ? "красному" : "синему";
}

/** Elapsed seconds currently shown on the desk for this fight snapshot. */
function getDisplayedElapsedSeconds(
  fight: Pick<
    FightDto,
    | "status"
    | "actualStartTime"
    | "actualEndTime"
    | "pausedAt"
    | "totalPausedDuration"
  >,
): number {
  if (!fight.actualStartTime) return 0;
  const start = new Date(fight.actualStartTime).getTime();
  const paused = fight.totalPausedDuration || 0;

  if (fight.status === "COMPLETED") {
    const end = fight.actualEndTime
      ? new Date(fight.actualEndTime).getTime()
      : Date.now();
    return Math.max(0, Math.floor((end - start - paused * 1000) / 1000));
  }

  if (fight.status === "PAUSED") {
    const pauseRef = fight.pausedAt || fight.actualEndTime;
    if (pauseRef) {
      return Math.max(
        0,
        Math.floor(
          (new Date(pauseRef).getTime() - start - paused * 1000) / 1000,
        ),
      );
    }
  }

  if (fight.status === "IN_PROGRESS") {
    return Math.max(0, Math.floor((Date.now() - start - paused * 1000) / 1000));
  }

  return 0;
}

export function useFightDesk(fightId: string, eventId: string): UseFightDesk {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isFullscreen = searchParams?.get("fullscreen") === "1";

  /** Соревнование завершено — пульт только для чтения. */
  const { lock } = useEventLocked(eventId || undefined);
  /**
   * Кто ведёт бой — по той же политике, что на бэкенде (canOperateFight):
   * админ и судья боя всегда, судья ковра — пока бой не идёт. Идущий бой
   * другого судьи пульт не ведёт, хотя и остаётся открытым на просмотр.
   */
  const access = useJudgeEventAccess(eventId);

  const [updatingScores, setUpdatingScores] = useState(false);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decisionReason, setDecisionReason] = useState("");
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [undoStack, setUndoStack] = useState<ScoreSnapshot[]>([]);
  /** Elapsed seconds frozen when entering a finish flow (stop / decision / early outcome). */
  const frozenElapsedRef = useRef<number | null>(null);

  const {
    data: fight,
    loading,
    error,
    refetch: refetchFight,
  } = useFight(fightId, {
    enabled: Boolean(fightId),
    // 3 с вместо 1 с: табло времени в UI тикает локально от actualStartTime,
    // а синк счёта/статуса с сервера раз в 3 с неощутим. Сильно снижает
    // запросы/мин и риск упереться в глобальный rate-limit бэка (120/мин).
    refetchInterval: Boolean(fightId) ? 3000 : false,
  });

  const isFightCompleted = fight?.status === "COMPLETED";
  const fightStatus = fight?.status ?? "";
  const matId = fight?.mat?.id;
  const needsMatOccupancyCheck = fightStatus === "SCHEDULED";

  useEffect(() => {
    setUndoStack([]);
    frozenElapsedRef.current = null;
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
      refetchInterval: needsMatOccupancyCheck ? 5000 : false,
    },
  );

  const bracketId = fight?.bracketId;
  const { data: bracketFights } = useEventFights(
    eventId,
    { bracketId },
    {
      enabled: Boolean(eventId && bracketId && isFightCompleted),
      refetchInterval: isFightCompleted ? 5000 : false,
    },
  );

  const nextFight = useMemo(
    () =>
      // Очередь текущего ковра — общий селектор из entities/bracket: тот же
      // порядок, что на экране ковров и в списке событий.
      selectNextFightOnMat(matFights, fightId),
    [matFights, fightId],
  );

  /** Next bracket fight already started/finished → reopen would break the grid. */
  /**
   * Следующий бой сетки уже начат/сыгран → reopen сорвал бы сетку. Проверяем и
   * бои на паузе, и завершённые: пауза — это уже начатый бой, а не «не начатый».
   */
  const reopenBlockedByDownstream = useMemo(() => {
    if (!fight?.winner?.id || !bracketFights) return false;
    const winnerId = fight.winner.id;
    return bracketFights.some(
      (f) =>
        f.id !== fightId &&
        f.round > fight.round &&
        (f.participant1?.id === winnerId || f.participant2?.id === winnerId) &&
        (isLiveStatus(f.status) || f.status === "COMPLETED"),
    );
  }, [bracketFights, fight, fightId]);

  const otherLiveOnMat = useMemo(() => {
    if (!matFights || !needsMatOccupancyCheck) return null;
    return (
      matFights.find((item) => item.id !== fightId && isLiveFight(item)) ?? null
    );
  }, [matFights, fightId, needsMatOccupancyCheck]);

  const eventNotStartedLabel = "Соревнование ещё не начато";
  const eventNotStartedReason =
    "Соревнование ещё не начато — вести бои нельзя.";

  const startBlockedReason = lock.resultsLocked
    ? // Завершение/отмена/архив объясняет баннер — не дублируем причину.
      null
    : !lock.started
      ? eventNotStartedReason
      : otherLiveOnMat
        ? "На этом ковре уже идёт другой бой. Дождитесь его завершения."
        : null;

  const categoryLabel = useMemo(() => {
    const wc = fight?.bracket?.weightCategory;
    if (!wc) return "Категория не указана";
    return `${wc.discipline?.displayName || ""} • ${wc.ageGroup?.name || ""} • ${wc.label || ""} кг`;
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

  // Судью боя проставляет бэкенд сам — на старте он берёт активного судью,
  // который запустил бой (FightsService.resolveJudgeForStart). Отдельная
  // ручка назначения есть только у администратора, поэтому пульту судьи она не
  // нужна и вызывать её отсюда было ошибкой: ответ 403 на каждый стоп.
  const handleStartFight = useCallback(async () => {
    if (otherLiveOnMat) {
      notify.error("Нельзя начать бой", {
        description:
          "На этом ковре уже идёт другой бой. Дождитесь его завершения.",
      });
      return;
    }
    try {
      await startFightApi(fightId);
      setUndoStack([]);
      notify.success("Бой начат");
    } catch (err: unknown) {
      notifyApiError(err, "Не удалось начать бой");
    }
  }, [fightId, otherLiveOnMat]);

  const settleCompletedClock = useCallback(
    async (completed: FightDto) => {
      // Backend finalize already freezes endTime at pausedAt; keep a small
      // client correction for races / older API builds.
      const frozen = frozenElapsedRef.current;
      frozenElapsedRef.current = null;
      if (frozen == null) return;
      const shown = getDisplayedElapsedSeconds(completed);
      const overshoot = shown - frozen;
      if (overshoot > 0) {
        await adjustFightPausedDuration(fightId, -overshoot);
      }
    },
    [fightId],
  );

  const handleStopFight = useCallback(async () => {
    try {
      const completed = await completeFightApi(fightId);
      await settleCompletedClock(completed);
      setUndoStack([]);
      notify.success("Бой завершен");
    } catch (err: unknown) {
      // Ничью обрабатываем на клиенте до вызова API; этот путь — запасной.
      if (
        err instanceof ApiError &&
        err.message.toLowerCase().includes("ничья")
      ) {
        setDecisionReason("");
        setDecisionOpen(true);
        return;
      }
      notifyApiError(err, "Не удалось завершить бой");
      throw err;
    }
  }, [fightId, settleCompletedClock]);

  const isScoreDraw = Boolean(
    fight && (fight.participant1Score ?? 0) === (fight.participant2Score ?? 0),
  );

  const handleRequestStop = useCallback(async () => {
    if (fight?.status === "IN_PROGRESS") {
      try {
        const pausedFight = await pauseFightApi(fightId);
        frozenElapsedRef.current = getDisplayedElapsedSeconds(pausedFight);
      } catch (err: unknown) {
        notifyApiError(err, "Не удалось поставить бой на паузу");
        return false;
      }
    } else if (fight) {
      frozenElapsedRef.current = getDisplayedElapsedSeconds(fight);
    }
    return true;
  }, [fight, fightId]);

  const handleEnsurePaused = useCallback(async () => {
    // После отмены стоп-диалога таймер не должен снова идти.
    if (fight?.status === "IN_PROGRESS") {
      try {
        const pausedFight = await pauseFightApi(fightId);
        if (frozenElapsedRef.current == null) {
          frozenElapsedRef.current = getDisplayedElapsedSeconds(pausedFight);
        }
      } catch (err: unknown) {
        notifyApiError(err, "Не удалось оставить бой на паузе");
      }
    }
  }, [fight?.status, fightId]);

  const handleSubmitDecision = useCallback(
    async (winnerId: string) => {
      const reason = decisionReason.trim();
      if (!reason) {
        notify.error("Укажите причину решения");
        return;
      }
      setSubmittingDecision(true);
      try {
        if (fight?.status === "IN_PROGRESS") {
          const pausedFight = await pauseFightApi(fightId);
          frozenElapsedRef.current = getDisplayedElapsedSeconds(pausedFight);
        } else if (fight && frozenElapsedRef.current == null) {
          frozenElapsedRef.current = getDisplayedElapsedSeconds(fight);
        }
        const completed = await submitFightDecisionApi(fightId, {
          winnerId,
          reason,
        });
        await settleCompletedClock(completed);
        setDecisionOpen(false);
        setDecisionReason("");
        setUndoStack([]);
        notify.success("Бой завершен: решение судьи");
      } catch (err: unknown) {
        notifyApiError(err, "Не удалось вынести решение судьи");
      } finally {
        setSubmittingDecision(false);
      }
    },
    [fight, fightId, decisionReason, settleCompletedClock],
  );

  const handleAddTime = useCallback(
    async (seconds: number) => {
      try {
        await adjustFightPausedDuration(fightId, seconds);
        const abs = Math.abs(seconds);
        const amount = abs >= 60 ? `${Math.floor(abs / 60)} мин` : `${abs} с`;
        notify.success(
          seconds >= 0 ? `Добавлено ${amount}` : `Убрано ${amount}`,
        );
      } catch (err: unknown) {
        notifyApiError(err, "Не удалось изменить время");
      }
    },
    [fightId],
  );

  const handlePauseFight = useCallback(async () => {
    try {
      await pauseFightApi(fightId);
      notify.success("Бой поставлен на паузу");
    } catch (err: unknown) {
      notifyApiError(err, "Не удалось поставить бой на паузу");
    }
  }, [fightId]);

  const handleResumeFight = useCallback(async () => {
    try {
      await resumeFightApi(fightId);
      frozenElapsedRef.current = null;
      notify.success("Бой возобновлен");
    } catch (err: unknown) {
      notifyApiError(err, "Не удалось возобновить бой");
    }
  }, [fightId]);

  const handleAdjustScore = useCallback(
    async (participant: SideKey, delta: number) => {
      if (!fight) return;
      const currentP1 = fight.participant1Score ?? 0;
      const currentP2 = fight.participant2Score ?? 0;
      const nextP1 =
        participant === "P1" ? Math.max(0, currentP1 + delta) : currentP1;
      const nextP2 =
        participant === "P2" ? Math.max(0, currentP2 + delta) : currentP2;
      if (nextP1 === currentP1 && nextP2 === currentP2) return;

      const sign = delta > 0 ? "+" : "";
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
        notifyApiError(err, "Не удалось обновить счёт");
      } finally {
        setUpdatingScores(false);
      }
    },
    [fight, fightId, pushUndo],
  );

  const handleSurrender = useCallback(
    async (participant: SideKey) => {
      if (!fight) return;
      setUpdatingScores(true);
      try {
        if (fight.status === "IN_PROGRESS") {
          const pausedFight = await pauseFightApi(fightId);
          frozenElapsedRef.current = getDisplayedElapsedSeconds(pausedFight);
        } else if (frozenElapsedRef.current == null) {
          frozenElapsedRef.current = getDisplayedElapsedSeconds(fight);
        }
        await updateFightScoresApi(fightId, {
          participant1Score: fight.participant1Score ?? 0,
          participant2Score: fight.participant2Score ?? 0,
          participant1Penalty: fight.participant1Penalty ?? 0,
          participant2Penalty: fight.participant2Penalty ?? 0,
          participant1Submission: participant === "P2",
          participant2Submission: participant === "P1",
        });
        const completed = await completeFightApi(fightId);
        await settleCompletedClock(completed);
        setUndoStack([]);
        notify.success("Бой завершен: сдача");
      } catch (err: unknown) {
        notifyApiError(err, "Не удалось зафиксировать сдачу");
      } finally {
        setUpdatingScores(false);
      }
    },
    [fight, fightId, settleCompletedClock],
  );

  const handleAwardOpponent = useCallback(
    async (
      loser: SideKey,
      reason: string,
      successMessage: string,
      errorTitle: string,
    ) => {
      if (!fight?.participant1 || !fight.participant2) return;
      const winnerId =
        loser === "P1" ? fight.participant2.id : fight.participant1.id;
      setUpdatingScores(true);
      try {
        if (fight.status === "IN_PROGRESS") {
          const pausedFight = await pauseFightApi(fightId);
          frozenElapsedRef.current = getDisplayedElapsedSeconds(pausedFight);
        } else if (frozenElapsedRef.current == null) {
          frozenElapsedRef.current = getDisplayedElapsedSeconds(fight);
        }
        const completed = await submitFightDecisionApi(fightId, {
          winnerId,
          reason,
        });
        await settleCompletedClock(completed);
        setUndoStack([]);
        notify.success(successMessage);
      } catch (err: unknown) {
        notifyApiError(err, errorTitle);
      } finally {
        setUpdatingScores(false);
      }
    },
    [fight, fightId, settleCompletedClock],
  );

  const handleInjury = useCallback(
    (injured: SideKey) =>
      handleAwardOpponent(
        injured,
        "Травма",
        "Бой завершен: травма",
        "Не удалось зафиксировать травму",
      ),
    [handleAwardOpponent],
  );

  const handleDisqualification = useCallback(
    (offender: SideKey) =>
      handleAwardOpponent(
        offender,
        "Дисквалификация",
        "Бой завершен: дисквалификация",
        "Не удалось зафиксировать дисквалификацию",
      ),
    [handleAwardOpponent],
  );

  const handleAdjustPenalty = useCallback(
    async (participant: SideKey, delta: number) => {
      if (!fight) return;
      const currentPen1 = fight.participant1Penalty ?? 0;
      const currentPen2 = fight.participant2Penalty ?? 0;
      const nextPen1 =
        participant === "P1" ? Math.max(0, currentPen1 + delta) : currentPen1;
      const nextPen2 =
        participant === "P2" ? Math.max(0, currentPen2 + delta) : currentPen2;
      if (nextPen1 === currentPen1 && nextPen2 === currentPen2) return;

      const sign = delta > 0 ? "+" : "";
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
        notifyApiError(err, "Не удалось обновить пенальти");
      } finally {
        setUpdatingScores(false);
      }
    },
    [fight, fightId, pushUndo],
  );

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
      notifyApiError(err, "Не удалось отменить действие");
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId, undoStack]);

  const handleReopen = useCallback(async () => {
    if (!fight?.actualStartTime) {
      setUpdatingScores(true);
      try {
        await reopenFightApi(fightId);
        setUndoStack([]);
        notify.success("Результат отменён — можно изменить счёт или исход");
      } catch (err: unknown) {
        notifyApiError(err, "Не удалось отменить результат");
        throw err;
      } finally {
        setUpdatingScores(false);
      }
      return;
    }

    const startMs = new Date(fight.actualStartTime).getTime();
    const pausedBefore = fight.totalPausedDuration || 0;
    const endMs = fight.actualEndTime
      ? new Date(fight.actualEndTime).getTime()
      : fight.pausedAt
        ? new Date(fight.pausedAt).getTime()
        : null;
    // Время на табло в момент завершения — его и нужно сохранить после reopen.
    const frozenElapsed =
      endMs != null
        ? Math.max(
            0,
            Math.floor((endMs - startMs - pausedBefore * 1000) / 1000),
          )
        : null;

    setUpdatingScores(true);
    try {
      const reopened = await reopenFightApi(fightId);
      setUndoStack([]);

      if (frozenElapsed != null && reopened.actualStartTime) {
        const reopenStart = new Date(reopened.actualStartTime).getTime();
        const pausedAfter = reopened.totalPausedDuration || 0;
        let shown = frozenElapsed;
        if (reopened.status === "PAUSED" && reopened.pausedAt) {
          shown = Math.max(
            0,
            Math.floor(
              (new Date(reopened.pausedAt).getTime() -
                reopenStart -
                pausedAfter * 1000) /
                1000,
            ),
          );
        } else if (reopened.status === "IN_PROGRESS") {
          shown = Math.max(
            0,
            Math.floor((Date.now() - reopenStart - pausedAfter * 1000) / 1000),
          );
        }
        const overshoot = shown - frozenElapsed;
        // API: negative seconds shorten the displayed clock.
        if (overshoot > 0) {
          await adjustFightPausedDuration(fightId, -overshoot);
        }
      }

      notify.success("Результат отменён — можно изменить счёт или исход");
    } catch (err: unknown) {
      notifyApiError(err, "Не удалось отменить результат");
      throw err;
    } finally {
      setUpdatingScores(false);
    }
  }, [fight, fightId]);

  const handleToggleFullscreen = useCallback(() => {
    const basePath = `/admin/${eventId}/fights/${fightId}`;
    if (isFullscreen) router.push(basePath);
    else router.push(`${basePath}?fullscreen=1`);
  }, [eventId, fightId, isFullscreen, router]);

  const isFightRunning = fightStatus === "IN_PROGRESS";
  const isFightPaused = fightStatus === "PAUSED";
  // Соревнование завершено/отменено/в архиве: ни старта, ни пауз, ни правок
  // счёта — пульт превращается в просмотр (та же политика, что на бэкенде).
  const eventLocked = lock.resultsLocked;
  // Ведение боя (старт, счёт, паузы, решения) открывается только после старта
  // соревнования. Подготовка боя (ковёр, судья) на пульте не ведётся и до
  // старта не блокируется — за неё отвечают доски ковров и событий.
  const fightLocked = lock.fightOpsLocked;
  // Своя подписка «не начато», пока событие просто не стартовало (не закрыто
  // завершением/отменой/архивом — для них есть eventLocked-баннер).
  const eventNotStarted = !lock.started && !eventLocked;
  /**
   * Идущий бой ведёт другой судья: пульт показывает бой, но табло закрыто до
   * паузы — на паузе судья ковра может забрать бой и продолжить его.
   */
  const foreignJudgeReason =
    fight && isFightRunning && !access.canOperateFight(fight)
      ? "Бой ведёт другой судья: пока бой идёт, счёт и время недоступны. Замена возможна на паузе."
      : null;
  /** Та же причина короткой строкой — для тесной шапки телефона. */
  const foreignJudgeLabel = foreignJudgeReason
    ? "Бой ведёт другой судья"
    : null;
  const canOperate = foreignJudgeReason === null;
  const canStart =
    fightStatus === "SCHEDULED" &&
    !otherLiveOnMat &&
    !fightLocked &&
    canOperate;
  const canStop =
    (isFightRunning || isFightPaused) && !fightLocked && canOperate;
  const canPause = isFightRunning && !fightLocked && canOperate;
  const canResume = isFightPaused && !fightLocked && canOperate;
  const canEditScores =
    (isFightRunning || isFightPaused) && !fightLocked && canOperate;
  const canUndo = canEditScores && undoStack.length > 0 && !updatingScores;
  const lastUndoLabel =
    undoStack.length > 0 ? undoStack[undoStack.length - 1].label : null;
  const canReopen =
    isFightCompleted &&
    !fight?.isBye &&
    !reopenBlockedByDownstream &&
    !fightLocked &&
    canOperate;
  /** Короткая подпись блокировки — для тесной шапки телефона. */
  const eventLockedLabel = eventLockHeadline(lock);
  const eventLockedReason = `${eventLockedLabel} — результаты боя изменить нельзя`;

  return {
    fight,
    loading,
    error,
    refetchFight,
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
    eventLocked,
    eventLockedLabel,
    eventLockedReason,
    eventNotStarted,
    eventNotStartedLabel,
    eventNotStartedReason,
    foreignJudgeReason,
    foreignJudgeLabel,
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
    handleToggleFullscreen,
    setDecisionOpen,
    setDecisionReason,
  };
}
