'use client';

import { useQuery, useMutation } from '@apollo/client';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useMe } from '@/shared/hooks/useMe';
import { useEffect, useState, useRef } from 'react';
import { GET_FIGHT, GET_NEXT_FIGHT_BY_MAT } from '@/entities/bracket/model/queries';
import { START_FIGHT, COMPLETE_FIGHT, ADD_FIGHT_TIME, PAUSE_FIGHT, RESUME_FIGHT, UPDATE_FIGHT_SCORES } from '@/entities/bracket/model/mutations';
import { Button } from '@/shared/ui/button';
import { Loader2, ArrowLeft, ArrowRight, Play, Square, Trophy, Pause, PlayCircle, Maximize2, Minimize2 } from 'lucide-react';
import { toast } from 'sonner';

// Компонент таймера
function FightTimer({
  startTime,
  isRunning,
  isPaused,
  pausedAt,
  totalPausedDuration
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
        // Если на паузе, показываем время до момента паузы
        const start = new Date(startTime).getTime();
        const pause = new Date(pausedAt).getTime();
        const paused = totalPausedDuration || 0;
        const elapsedMs = pause - start - (paused * 1000);
        setElapsed(Math.max(0, Math.floor(elapsedMs / 1000)));
      } else if (isRunning) {
        // Если идет, учитываем время паузы
        const start = new Date(startTime).getTime();
        const paused = totalPausedDuration || 0;
        const now = Date.now();
        const elapsedMs = now - start - (paused * 1000);
        setElapsed(Math.max(0, Math.floor(elapsedMs / 1000)));
      } else {
        // Если не идет и не на паузе, показываем 0
        setElapsed(0);
      }
    };

    updateTimer(); // Сразу обновляем
    intervalRef.current = setInterval(updateTimer, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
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
        {isPaused ? 'На паузе' : isRunning ? 'Бой идет' : 'Бой не начат'}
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
  const { data: meData, loading: meLoading } = useMe();

  const isJudge = Boolean(meData?.me?.isJudge);
  const isAuth = Boolean(meData?.me);

  const [startFight] = useMutation(START_FIGHT, {
    refetchQueries: [{ query: GET_FIGHT, variables: { id: fightId } }],
  });
  const [completeFight] = useMutation(COMPLETE_FIGHT, {
    refetchQueries: [{ query: GET_FIGHT, variables: { id: fightId } }],
  });
  const [pauseFight] = useMutation(PAUSE_FIGHT, {
    refetchQueries: [{ query: GET_FIGHT, variables: { id: fightId } }],
  });
  const [resumeFight] = useMutation(RESUME_FIGHT, {
    refetchQueries: [{ query: GET_FIGHT, variables: { id: fightId } }],
  });
  const [updateFightScores, { loading: updatingScores }] = useMutation(UPDATE_FIGHT_SCORES, {
    refetchQueries: [{ query: GET_FIGHT, variables: { id: fightId } }],
  });
  const [addFightTime, { loading: addingTime }] = useMutation(ADD_FIGHT_TIME, {
    refetchQueries: [{ query: GET_FIGHT, variables: { id: fightId } }],
  });

  // Проверяем доступ только для судей
  useEffect(() => {
    if (!meLoading && (!isAuth || !isJudge)) {
      router.push('/');
    }
  }, [meLoading, isAuth, isJudge, router]);

  const { data, loading, error } = useQuery(GET_FIGHT, {
    variables: { id: fightId },
    skip: !fightId || meLoading || !isAuth || !isJudge,
    fetchPolicy: 'cache-and-network',
    pollInterval: 1000, // Обновляем каждую секунду для таймера
  });

  const fight = data?.fight;
  const isFightCompleted = fight?.status === 'COMPLETED';
  const matId = fight?.mat?.id;

  const { data: nextFightData } = useQuery(GET_NEXT_FIGHT_BY_MAT, {
    variables: { matId: matId ?? '' },
    skip: !matId || !isFightCompleted,
    fetchPolicy: 'cache-and-network',
  });
  const nextFight = nextFightData?.nextFightByMat;

  if (meLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if (!isAuth || !isJudge) {
    return null; // Редирект произойдет через useEffect
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <p>Ошибка при загрузке боя: {error.message}</p>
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

  if (!fight) {
    return (
      <div className="p-8">
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          <p>Бой не найден</p>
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

  const isFightRunning = fight.status === 'IN_PROGRESS';
  const isFightPaused = fight.status === 'PAUSED';
  const canStart = fight.status === 'SCHEDULED';
  const canStop = isFightRunning;
  const canPause = isFightRunning;
  const canResume = isFightPaused;
  /** Очки можно менять во время боя и на паузе, но не до старта и не после завершения */
  const canEditScores = isFightRunning || isFightPaused;

  const getErrorMessage = (err: unknown) => (err instanceof Error ? err.message : "Неизвестная ошибка");

  const handleStartFight = async () => {
    try {
      await startFight({ variables: { id: fightId } });
      toast.success('Бой начат');
    } catch (err: unknown) {
      toast.error('Ошибка при запуске боя', {
        description: getErrorMessage(err),
      });
    }
  };

  const handleStopFight = async () => {
    try {
      await completeFight({ variables: { id: fightId } });
      toast.success('Бой завершен');
    } catch (err: unknown) {
      toast.error('Ошибка при завершении боя', {
        description: getErrorMessage(err),
      });
    }
  };

  const handleAddTime = async (seconds: number) => {
    try {
      await addFightTime({ variables: { fightId, seconds } });
      toast.success(`Добавлено ${seconds} сек`);
    } catch (err: unknown) {
      toast.error('Ошибка при добавлении времени', {
        description: getErrorMessage(err),
      });
    }
  };

  const handlePauseFight = async () => {
    try {
      await pauseFight({ variables: { id: fightId } });
      toast.success('Бой поставлен на паузу');
    } catch (err: unknown) {
      toast.error('Ошибка при постановке на паузу', {
        description: getErrorMessage(err),
      });
    }
  };

  const handleResumeFight = async () => {
    try {
      await resumeFight({ variables: { id: fightId } });
      toast.success('Бой возобновлен');
    } catch (err: unknown) {
      toast.error('Ошибка при возобновлении боя', {
        description: getErrorMessage(err),
      });
    }
  };

  const handleAdjustScore = async (participant: 'P1' | 'P2', delta: number) => {
    const currentP1 = fight.participant1Score ?? 0;
    const currentP2 = fight.participant2Score ?? 0;

    const nextP1 = participant === 'P1' ? Math.max(0, currentP1 + delta) : currentP1;
    const nextP2 = participant === 'P2' ? Math.max(0, currentP2 + delta) : currentP2;

    try {
      await updateFightScores({
        variables: {
          fightId,
          participant1Score: nextP1,
          participant2Score: nextP2,
          participant1Penalty: fight.participant1Penalty ?? 0,
          participant2Penalty: fight.participant2Penalty ?? 0,
          participant1Submission: fight.participant1Submission,
          participant2Submission: fight.participant2Submission,
        },
      });
    } catch (err: unknown) {
      toast.error('Ошибка при обновлении очков', {
        description: getErrorMessage(err),
      });
    }
  };

  const handleAdjustPenalty = async (participant: 'P1' | 'P2', delta: number) => {
    const currentPen1 = fight.participant1Penalty ?? 0;
    const currentPen2 = fight.participant2Penalty ?? 0;

    const nextPen1 = participant === 'P1' ? Math.max(0, currentPen1 + delta) : currentPen1;
    const nextPen2 = participant === 'P2' ? Math.max(0, currentPen2 + delta) : currentPen2;

    try {
      await updateFightScores({
        variables: {
          fightId,
          participant1Score: fight.participant1Score ?? 0,
          participant2Score: fight.participant2Score ?? 0,
          participant1Penalty: nextPen1,
          participant2Penalty: nextPen2,
          participant1Submission: fight.participant1Submission,
          participant2Submission: fight.participant2Submission,
        },
      });
    } catch (err: unknown) {
      toast.error('Ошибка при обновлении пенальти', {
        description: getErrorMessage(err),
      });
    }
  };

  const categoryLabel = fight.bracket?.weightCategory
    ? `${fight.bracket.weightCategory.discipline?.displayName || ''} • ${fight.bracket.weightCategory.ageGroup?.name || ''} • ${fight.bracket.weightCategory.label || ''} кг`
    : 'Категория не указана';

  const handleToggleFullscreen = () => {
    const basePath = `/admin/${eventId}/fights/${fightId}`;
    if (isFullscreen) {
      router.push(basePath);
    } else {
      router.push(`${basePath}?fullscreen=1`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-900">
      {/* Хедер с таймером и управлением */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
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
                onClick={() => nextFight && router.push(`/admin/${eventId}/fights/${nextFight.id}${isFullscreen ? '?fullscreen=1' : ''}`)}
                size="sm"
                disabled={!isFightCompleted || !nextFight}
                className="bg-[var(--main-red)] text-white hover:bg-[var(--main-red)] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Следующий бой
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
            <div className="text-center flex-1">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                {categoryLabel}
              </h2>
              {fight.isFinal && (
                <span className="inline-block px-3 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 rounded-full text-xs font-medium">
                  Финал
                </span>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 w-24">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleToggleFullscreen}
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

          <div className="flex items-center justify-between">
            <div className="flex-1">
              <FightTimer
                startTime={fight.actualStartTime}
                isRunning={isFightRunning}
                isPaused={isFightPaused}
                pausedAt={fight.pausedAt}
                totalPausedDuration={fight.totalPausedDuration}
              />
            </div>

            <div className="flex items-center gap-3">
              <Button
                onClick={handleStartFight}
                disabled={!canStart || isFightCompleted}
                className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                size="lg"
              >
                <Play className="w-5 h-5 mr-2" />
                Старт
              </Button>

              {(canPause || canResume) && (
                <>
                  {canPause && (
                    <Button
                      onClick={handlePauseFight}
                      disabled={isFightCompleted}
                      className="bg-yellow-600 hover:bg-yellow-700 text-white disabled:opacity-50 disabled:cursor-not-allowed min-w-[10.5rem]"
                      size="lg"
                    >
                      <Pause className="w-5 h-5 mr-2" />
                      Пауза
                    </Button>
                  )}
                  {canResume && (
                    <Button
                      onClick={handleResumeFight}
                      disabled={isFightCompleted}
                      className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed min-w-[10.5rem]"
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
                disabled={!canStop || isFightCompleted}
                className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                size="lg"
              >
                <Square className="w-5 h-5 mr-2" />
                Стоп
              </Button>

              <div className="flex flex-col gap-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 px-2 py-1.5">
                <span className="text-[10px] uppercase tracking-wide text-gray-500 dark:text-gray-400 text-center">Время</span>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    onClick={() => handleAddTime(1)}
                    disabled={!canEditScores || addingTime}
                    variant="outline"
                    size="sm"
                    className="h-7 min-w-0 px-2 text-xs border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  >
                    +1с
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleAddTime(10)}
                    disabled={!canEditScores || addingTime}
                    variant="outline"
                    size="sm"
                    className="h-7 min-w-0 px-2 text-xs border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  >
                    +10с
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleAddTime(60)}
                    disabled={!canEditScores || addingTime}
                    variant="outline"
                    size="sm"
                    className="h-7 min-w-0 px-2 text-xs border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-900/50"
                  >
                    +1мин
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Основной контент - карточки бойцов */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 gap-6">
          {/* Участник 1 - сверху */}
          <div className="bg-red-50 dark:bg-red-900/30 rounded-lg shadow-lg border-2 border-red-300 dark:border-red-700 p-8">
            {fight.participant1 ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-left flex-1 min-w-0">
                  <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white mb-5">
                    {fight.participant1.lastName} {fight.participant1.firstName}
                    {fight.participant1.middleName && ` ${fight.participant1.middleName}`}
                  </h1>
                  {fight.participant1.organization && (
                    <p className="text-base text-red-700 dark:text-red-300 font-medium">
                      {fight.participant1.organization}
                    </p>
                  )}
                  {fight.winner?.id === fight.participant1.id && (
                    <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mt-3">
                      <Trophy className="w-6 h-6" />
                      <span className="text-lg font-semibold">Победитель</span>
                    </div>
                  )}
                  {fight.participant1Submission && (
                    <div className="mt-3">
                      <span className="px-4 py-2 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 rounded-full text-base font-semibold">
                        Сдача
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="flex justify-between w-full">
                    <div className="flex flex-col gap-0.5 rounded-lg border border-red-300 dark:border-red-600 bg-red-50 dark:bg-red-900/30 px-2 py-1.5">
                        <span className="text-[10px] uppercase tracking-wide text-red-600 dark:text-red-300 text-center">Пен</span>
                        <span className="text-xl font-bold text-red-900 dark:text-red-100 tabular-nums text-center">
                          {fight.participant1Penalty ?? 0}
                        </span>
                        <div className="flex gap-0.5 justify-center">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-6 min-w-6 p-0 text-xs border-red-300 text-red-800 hover:bg-red-100 dark:border-red-600 dark:text-red-200 dark:hover:bg-red-900/50"
                            disabled={updatingScores || !canEditScores}
                            onClick={() => handleAdjustPenalty('P1', 1)}
                          >
                            +1
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-6 min-w-6 p-0 text-xs border-red-300 text-red-800 hover:bg-red-100 dark:border-red-600 dark:text-red-200 dark:hover:bg-red-900/50"
                            disabled={updatingScores || !canEditScores}
                            onClick={() => handleAdjustPenalty('P1', -1)}
                          >
                            -1
                          </Button>
                        </div>
                      </div>
                    <div className="inline-flex items-center gap-3 rounded-xl bg-red-100/80 dark:bg-red-900/40 px-6 py-4 min-w-[7rem] justify-center">
                      <span className="text-base text-red-800 dark:text-red-200 font-medium">Очки</span>
                      <span className="text-4xl font-bold text-red-900 dark:text-red-100 tabular-nums">
                        {fight.participant1Score ?? 0}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {[1, 2, 3, 4].map((v) => (
                      <Button
                        key={`p1-plus-${v}`}
                        size="sm"
                        variant="outline"
                        className="h-7 min-w-7 px-1.5 text-xs border-red-300 text-red-800 hover:bg-red-100 dark:border-red-600 dark:text-red-100 dark:hover:bg-red-900/60"
                        disabled={updatingScores || !canEditScores}
                        onClick={() => handleAdjustScore('P1', v)}
                      >
                        +{v}
                      </Button>
                    ))}
                    {[1, 2, 3, 4].map((v) => (
                      <Button
                        key={`p1-minus-${v}`}
                        size="sm"
                        variant="outline"
                        className="h-7 min-w-7 px-1.5 text-xs border-red-300 text-red-800 hover:bg-red-100 dark:border-red-600 dark:text-red-100 dark:hover:bg-red-900/60"
                        disabled={updatingScores || !canEditScores}
                        onClick={() => handleAdjustScore('P1', -v)}
                      >
                        -{v}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-3xl text-gray-400 dark:text-gray-500">TBD</p>
              </div>
            )}
          </div>

          {/* Разделитель */}
          <div className="flex items-center justify-center my-4">
            <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
            <div className="px-4">
              <span className="text-2xl font-bold text-gray-400 dark:text-gray-500">VS</span>
            </div>
            <div className="flex-1 border-t border-gray-300 dark:border-gray-600"></div>
          </div>

          {/* Участник 2 - снизу */}
          <div className="bg-blue-50 dark:bg-blue-900/30 rounded-lg shadow-lg border-2 border-blue-300 dark:border-blue-700 p-8">
            {fight.participant2 ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-left flex-1 min-w-0">
                  <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white mb-5">
                    {fight.participant2.lastName} {fight.participant2.firstName}
                    {fight.participant2.middleName && ` ${fight.participant2.middleName}`}
                  </h1>
                  {fight.participant2.organization && (
                    <p className="text-base text-blue-700 dark:text-blue-300 font-medium">
                      {fight.participant2.organization}
                    </p>
                  )}
                  {fight.winner?.id === fight.participant2.id && (
                    <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mt-3">
                      <Trophy className="w-6 h-6" />
                      <span className="text-lg font-semibold">Победитель</span>
                    </div>
                  )}
                  {fight.participant2Submission && (
                    <div className="mt-3">
                      <span className="px-4 py-2 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 rounded-full text-base font-semibold">
                        Сдача
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="flex justify-between w-full">
                    <div className="flex flex-col gap-0.5 rounded-lg border border-blue-300 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/30 px-2 py-1.5">
                      <span className="text-[10px] uppercase tracking-wide text-blue-600 dark:text-blue-300 text-center">Пен</span>
                      <span className="text-xl font-bold text-blue-900 dark:text-blue-100 tabular-nums text-center">
                        {fight.participant2Penalty ?? 0}
                      </span>
                      <div className="flex gap-0.5 justify-center">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-6 min-w-6 p-0 text-xs border-blue-300 text-blue-800 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-200 dark:hover:bg-blue-900/50"
                          disabled={updatingScores || !canEditScores}
                          onClick={() => handleAdjustPenalty('P2', 1)}
                        >
                          +1
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-6 min-w-6 p-0 text-xs border-blue-300 text-blue-800 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-200 dark:hover:bg-blue-900/50"
                          disabled={updatingScores || !canEditScores}
                          onClick={() => handleAdjustPenalty('P2', -1)}
                        >
                          -1
                        </Button>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-3 rounded-xl bg-blue-100/80 dark:bg-blue-900/40 px-6 py-4 min-w-[7rem] justify-center">
                      <span className="text-base text-blue-800 dark:text-blue-200 font-medium">Очки</span>
                      <span className="text-4xl font-bold text-blue-900 dark:text-blue-100 tabular-nums">
                        {fight.participant2Score ?? 0}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {[1, 2, 3, 4].map((v) => (
                      <Button
                        key={`p2-plus-${v}`}
                        size="sm"
                        variant="outline"
                        className="h-7 min-w-7 px-1.5 text-xs border-blue-300 text-blue-800 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-100 dark:hover:bg-blue-900/60"
                        disabled={updatingScores || !canEditScores}
                        onClick={() => handleAdjustScore('P2', v)}
                      >
                        +{v}
                      </Button>
                    ))}
                    {[1, 2, 3, 4].map((v) => (
                      <Button
                        key={`p2-minus-${v}`}
                        size="sm"
                        variant="outline"
                        className="h-7 min-w-7 px-1.5 text-xs border-blue-300 text-blue-800 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-100 dark:hover:bg-blue-900/60"
                        disabled={updatingScores || !canEditScores}
                        onClick={() => handleAdjustScore('P2', -v)}
                      >
                        -{v}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-3xl text-gray-400 dark:text-gray-500">TBD</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
