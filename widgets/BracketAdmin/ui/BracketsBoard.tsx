'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import { notify } from '@/shared/ui/notify';
import { Button } from '@/shared/ui/button';
import { BackToStagesLink } from '@/shared/ui/back-to-stages-link';
import { BracketVisualization } from '@/entities/bracket';
import { ConfirmModal } from '@/shared/ui/confirm-modal';
import { AlertCircle, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import {
  generateBrackets,
  getBracketsByEvent,
  useMatsByEvent,
  type BracketDto,
} from '@/entities/bracket';
import { startEvent, useEvent, useEventRegistrations } from '@/entities/event';
import { useCompetitionRegistrations } from '@/entities/participant';
import { ApiError } from '@/shared/api/http';
import { bracketCheckItems } from '../lib/stages';

export default function BracketsBoard() {
  const params = useParams();
  const eventId = params?.id as string;
  const router = useRouter();
  const [isGenerateDialogOpen, setIsGenerateDialogOpen] = useState(false);
  const [isStartDialogOpen, setIsStartDialogOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [starting, setStarting] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [collapsedDone, setCollapsedDone] = useState<Record<string, boolean>>({});

  const {
    data: brackets,
    loading,
    refetch,
  } = useAsyncResource(() => getBracketsByEvent(eventId), [eventId], {
    enabled: Boolean(eventId),
  });

  const { data: eventData, refetch: refetchEvent } = useEvent(eventId);
  const { data: eventRegistrations } = useEventRegistrations(eventId);
  const { data: competitionRegistrations } = useCompetitionRegistrations(eventId);
  const { data: mats } = useMatsByEvent(eventId);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generateBrackets(eventId);
      notify.success('Сетки сформированы');
      setIsGenerateDialogOpen(false);
      await refetch();
      await refetchEvent();
    } catch (error) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : 'Ошибка при формировании сеток',
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleStart = async () => {
    setStarting(true);
    try {
      await startEvent(eventId);
      notify.success('Соревнование начато');
      setIsStartDialogOpen(false);
      await refetchEvent();
    } catch (error) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : 'Ошибка при начале соревнования',
      );
    } finally {
      setStarting(false);
    }
  };

  const list: BracketDto[] = useMemo(() => brackets || [], [brackets]);

  /** Category label + unique filter key per bracket. */
  const categories = useMemo(() => {
    return list.map((b) => ({
      id: b.id,
      key: `${b.weightCategory.discipline.displayName}|${b.weightCategory.ageGroup.name}|${b.weightCategory.gender}|${b.weightCategory.label}`,
      label: `${b.weightCategory.discipline.displayName} — ${b.weightCategory.ageGroup.name} — ${
        b.weightCategory.gender === 'MALE' ? 'Мужчины' : 'Женщины'
      } — ${b.weightCategory.label} кг`,
    }));
  }, [list]);

  const visibleList =
    categoryFilter === 'all'
      ? list
      : list.filter(
          (b) =>
            categories.find((c) => c.id === b.id)?.key === categoryFilter,
        );

  const isEventOver = eventData?.isOver || false;
  const competitionStarted = Boolean(eventData?.startedAt);
  const setupLocked = competitionStarted || isEventOver;
  const totalRegistrations = eventRegistrations?.length || 0;
  const weighedCount = competitionRegistrations?.length || 0;

  const checkItems = bracketCheckItems({
    event: eventData || null,
    mats: mats || [],
    eventJudges: [],
    registrations: totalRegistrations,
    weighed: weighedCount,
    brackets: list,
    fights: [],
    weighingConfirmed: eventData?.weighingConfirmed ?? false,
  });
  const bracketsBlockedBy = list.length > 0
    ? []
    : checkItems.filter((item) => !item.done).map((item) => item.label);
  const bracketsLocked = bracketsBlockedBy.length > 0 || setupLocked;

  return (
    <div>
      <div className="mb-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold sm:text-3xl">Турнирные сетки</h1>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          {list.length > 0 && !competitionStarted && !isEventOver ? (
            <Button
              onClick={() => setIsStartDialogOpen(true)}
              disabled={loading || starting}
              className="shrink-0 bg-[var(--main-blue)] hover:bg-[var(--secondary-blue)]"
            >
              Начать соревнование
            </Button>
          ) : null}
          <Button
            onClick={() => setIsGenerateDialogOpen(true)}
            disabled={loading || generating || bracketsLocked}
            title={
              setupLocked
                ? 'Соревнование начато — сетки менять нельзя'
                : bracketsBlockedBy.length > 0
                  ? `Сначала выполните: ${bracketsBlockedBy.join('; ')}`
                  : undefined
            }
            className="shrink-0 bg-[var(--main-red)] hover:bg-[var(--secondary-red)]"
          >
            {generating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Формирование...
              </>
            ) : list.length > 0 ? (
              'Переформировать сетки'
            ) : (
              'Сформировать сетки'
            )}
          </Button>
        </div>
      </div>
      <BackToStagesLink eventId={eventId} />
      <p
        className={`mt-2 text-sm text-muted-foreground ${setupLocked ? '' : 'mb-6'}`}
      >
        Сформированные сетки по весовым категориям. Чтобы обновить — выполните
        предыдущие этапы и нажмите кнопку.
      </p>
      {setupLocked ? (
        <p className="mt-2 mb-6 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Соревнование уже начато — турнирные сетки менять нельзя.
          </span>
        </p>
      ) : null}

      {list.length === 0 && !loading ? (
        <div className="mb-6 rounded-lg border bg-card p-4 shadow-sm dark:bg-zinc-800">
          <p className="mb-3 text-sm font-medium">
            {bracketsLocked
              ? 'Формирование сеток пока недоступно. Что нужно сделать:'
              : 'Можно формировать сетки. Условия:'}
          </p>
          <ul className="space-y-1.5 text-sm">
            {checkItems.map((item) => (
              <li
                key={item.label}
                className={`flex items-start gap-1.5 ${
                  item.done
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {item.done ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <span>
                  {item.done
                    ? item.label
                    : `Сначала ${item.label.charAt(0).toLowerCase()}${item.label.slice(1)}`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {list.length > 1 ? (
        <div className="mb-6 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              categoryFilter === 'all'
                ? 'border-transparent bg-[var(--main-blue)] text-white'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            Все ({list.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(c.key)}
              className={`max-w-[260px] truncate rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                categoryFilter === c.key
                  ? 'border-transparent bg-[var(--main-blue)] text-white'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              }`}
              title={c.label}
            >
              {c.label}
            </button>
          ))}
        </div>
      ) : null}

      {loading && (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
        </div>
      )}

      {!loading && visibleList.length > 0 && (
        <div className="space-y-4">
          {visibleList.map((bracket) => {
            const allDone =
              bracket.fights.length > 0 &&
              bracket.fights.every((f) => f.status === 'COMPLETED');
            const winnerName = (() => {
              if (!allDone) return null;
              const finalFight =
                [...bracket.fights]
                  .sort((a, b) => b.round - a.round)
                  .find((f) => f.isFinal) ??
                [...bracket.fights].sort((a, b) => b.round - a.round)[0];
              const w = finalFight?.winner;
              return w ? [w.lastName, w.firstName].filter(Boolean).join(' ') : null;
            })();
            const isCollapsed = collapsedDone[bracket.id] ?? false;
            const categoryLabel =
              categories.find((c) => c.id === bracket.id)?.label ?? '';

            return (
              <div
                key={bracket.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6"
              >
                <div className="mb-4 min-w-0">
                  {allDone && winnerName ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedDone((prev) => ({
                          ...prev,
                          [bracket.id]: !isCollapsed,
                        }))
                      }
                      className="flex w-full items-baseline gap-2 text-left"
                    >
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {isCollapsed ? '▸' : '▾'}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xl font-semibold">
                          {categoryLabel}
                        </span>
                        <span className="text-sm text-emerald-700 dark:text-emerald-300">
                          Победитель: {winnerName}
                        </span>
                      </span>
                    </button>
                  ) : (
                    <>
                      <h2 className="truncate text-xl font-semibold">
                        {categoryLabel}
                      </h2>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Размер сетки: {bracket.bracketSize} участников
                        {bracket.startTime && (
                          <>
                            {' '}• Начало:{' '}
                            {new Date(bracket.startTime).toLocaleString('ru-RU')}
                          </>
                        )}
                      </p>
                    </>
                  )}
                </div>
                {!(allDone && winnerName && isCollapsed) ? (
                  <BracketVisualization
                    bracket={bracket}
                    onFightClick={(fightId) => {
                      router.push(`/admin/${eventId}/fights/${fightId}`);
                    }}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={isGenerateDialogOpen}
        onOpenChange={setIsGenerateDialogOpen}
        title="Формирование турнирных сеток"
        confirmLabel="Сформировать"
        confirmPendingLabel="Формирование..."
        pending={generating}
        onConfirm={() => void handleGenerate()}
      >
        <div>
          <p className="mb-2 text-sm text-muted-foreground">
            Будет создана олимпийская система сеток по весовым категориям из
            взвешенных спортсменов. Убедитесь, что:
          </p>
          <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
            <li>Добавлены ковры и назначены судьи хотя бы на один ковёр</li>
            <li>Проведено взвешивание спортсменов</li>
          </ul>
          {list.length > 0 ? (
            <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">
              Существующие сетки будут заменены.
            </p>
          ) : null}
          <p className="mt-2 text-sm text-muted-foreground">Продолжить?</p>
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={isStartDialogOpen}
        onOpenChange={setIsStartDialogOpen}
        title="Начало соревнования"
        description="После начала нельзя будет менять участников и турнирные сетки. Это действие нельзя отменить."
        confirmLabel="Начать соревнование"
        confirmPendingLabel="Запуск..."
        pending={starting}
        onConfirm={() => void handleStart()}
      />
    </div>
  );
}
