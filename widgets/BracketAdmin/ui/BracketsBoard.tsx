'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import { notify } from '@/shared/ui/notify';
import { Button } from '@/shared/ui/button';
import { BracketVisualization } from '@/entities/bracket';
import { ConfirmModal } from '@/shared/ui/confirm-modal';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { InfoIcon, Loader2, Trash2, Ban } from 'lucide-react';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import {
  deleteBracket,
  generateBrackets,
  getBracketsByEvent,
  type BracketDto,
} from '@/entities/bracket';
import { useEvent, useEventRegistrations } from '@/entities/event';
import { useCompetitionRegistrations } from '@/entities/participant';
import { ApiError } from '@/shared/api/http';
import { bracketPreconditions } from '../lib/stages';

export default function BracketsBoard() {
  const params = useParams();
  const eventId = params?.id as string;
  const router = useRouter();
  const [isGenerateDialogOpen, setIsGenerateDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [bracketToDelete, setBracketToDelete] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [compact, setCompact] = useState(true);
  const [collapsedDone, setCollapsedDone] = useState<Record<string, boolean>>({});

  const {
    data: brackets,
    loading,
    refetch,
  } = useAsyncResource(() => getBracketsByEvent(eventId), [eventId], {
    enabled: Boolean(eventId),
  });

  const { data: eventData } = useEvent(eventId);
  const { data: eventRegistrations } = useEventRegistrations(eventId);
  const { data: competitionRegistrations } = useCompetitionRegistrations(eventId);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generateBrackets(eventId);
      notify.success('Сетки сформированы');
      setIsGenerateDialogOpen(false);
      await refetch();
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

  const handleDelete = async () => {
    if (!bracketToDelete) return;
    setDeleting(true);
    try {
      await deleteBracket(eventId, bracketToDelete);
      notify.success('Сетка удалена');
      setIsDeleteDialogOpen(false);
      setBracketToDelete(null);
      await refetch();
    } catch (error) {
      notify.error(
        error instanceof ApiError ? error.message : 'Ошибка при удалении сетки',
      );
    } finally {
      setDeleting(false);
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
  const totalRegistrations = eventRegistrations?.length || 0;
  const weighedCount = competitionRegistrations?.length || 0;

  const missingForBrackets = bracketPreconditions({
    event: eventData || null,
    mats: [],
    eventJudges: [],
    registrations: totalRegistrations,
    weighed: weighedCount,
    brackets: list,
    fights: [],
    weighingConfirmed: eventData?.weighingConfirmed ?? false,
  });
  // Brackets can be regenerated only when no bracket is generated yet.
  const bracketsBlockedBy =
    list.length > 0 ? [] : missingForBrackets;
  const bracketsLocked = bracketsBlockedBy.length > 0;

  return (
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">
        {eventData?.title || 'Турнирные сетки'}
      </h1>
      <p className="mb-6 mt-2 text-sm text-muted-foreground">
        Сформированные сетки по весовым категориям. Чтобы обновить — выполните
        предыдущие этапы и нажмите кнопку.
      </p>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        {list.length > 1 ? (
          <div className="flex flex-wrap items-center gap-1.5">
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
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer select-none items-center gap-1.5 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={compact}
              onChange={(e) => setCompact(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--main-blue)]"
            />
            Компактно
          </label>
          <Button
            onClick={() => setIsGenerateDialogOpen(true)}
            disabled={loading || generating || bracketsLocked}
            title={
              bracketsBlockedBy.length > 0
                ? `Сначала выполните: ${bracketsBlockedBy.join('; ')}`
                : undefined
            }
            className="bg-[var(--main-red)] hover:bg-[var(--secondary-red)]"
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

      {list.length === 0 && !loading && (
        bracketsBlockedBy.length > 0 ? (
          <Alert className="mb-6">
            <Ban className="h-4 w-4" />
            <AlertDescription>
              Формирование сеток пока недоступно. Что нужно сделать:
              <ul className="mt-2 list-disc space-y-1 pl-4">
                {bracketsBlockedBy.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="mb-6">
            <InfoIcon className="h-4 w-4" />
            <AlertDescription>
              Сетки еще не сформированы. Нажмите кнопку «Сформировать сетки»
              для создания турнирных сеток.
            </AlertDescription>
          </Alert>
        )
      )}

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
                <div className="flex justify-between items-start mb-4 gap-3">
                  <div className="min-w-0">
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
                  {!isEventOver && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        setBracketToDelete(bracket.id);
                        setIsDeleteDialogOpen(true);
                      }}
                      disabled={deleting}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Удалить
                    </Button>
                  )}
                </div>
                {!(allDone && winnerName && isCollapsed) ? (
                  <BracketVisualization
                    bracket={bracket}
                    compact={compact}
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
          <p className="mt-2 text-sm text-muted-foreground">Продолжить?</p>
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          setIsDeleteDialogOpen(open);
          if (!open) setBracketToDelete(null);
        }}
        title="Удаление сетки"
        description="Вы уверены, что хотите удалить эту сетку? Это действие нельзя отменить. Все бои в этой сетке также будут удалены."
        confirmLabel="Удалить"
        confirmPendingLabel="Удаление..."
        pending={deleting}
        variant="destructive"
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
