'use client';

import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { notify } from '@/shared/ui/notify';
import { Button } from '@/shared/ui/button';
import { BackToStagesLink } from '@/shared/ui/back-to-stages-link';
import { SearchInput } from '@/shared/ui/search-input';
import { Card, CardContent } from '@/shared/ui/card';
import { BracketVisualization } from '@/entities/bracket';
import { ConfirmModal } from '@/shared/ui/confirm-modal';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Maximize2,
  Printer,
  Trophy,
} from 'lucide-react';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import {
  generateBrackets,
  getBracketsByEvent,
  useMatsByEvent,
  type BracketDto,
} from '@/entities/bracket';
import { startEvent, useEvent, useEventRegistrations } from '@/entities/event';
import { useCompetitionRegistrations } from '@/entities/participant';
import { isPlatformAdmin, useMe } from '@/entities/user';
import { ApiError } from '@/shared/api/http';
import { cn } from '@/shared/lib/utils';
import { Loader } from '@/shared/ui/loader';
import { bracketCheckItems } from '../lib/stages';
import { printBracket } from '../lib/printBracket';
import { BracketFullscreen } from './BracketFullscreen';

function genderShort(gender: string): string {
  return gender === 'MALE' ? 'М' : gender === 'FEMALE' ? 'Ж' : gender;
}

function bracketProgress(bracket: BracketDto) {
  const actionable = bracket.fights.filter(
    (f) => !(f.isBye && (!f.participant1 || !f.participant2)),
  );
  const total = actionable.length;
  const completed = actionable.filter((f) => f.status === 'COMPLETED').length;
  const live = actionable.filter(
    (f) => f.status === 'IN_PROGRESS' || f.status === 'PAUSED',
  ).length;
  return { total, completed, live };
}

export default function BracketsBoard() {
  const params = useParams();
  const eventId = params?.id as string;
  const router = useRouter();
  const { me, loading: meLoading } = useMe();
  const canAccess = isPlatformAdmin(me);
  const [isGenerateDialogOpen, setIsGenerateDialogOpen] = useState(false);
  const [isStartDialogOpen, setIsStartDialogOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [starting, setStarting] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [matFilter, setMatFilter] = useState<string>('all');
  const [athleteQuery, setAthleteQuery] = useState('');
  const [collapsedDone, setCollapsedDone] = useState<Record<string, boolean>>(
    {},
  );
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [fullscreenBracketId, setFullscreenBracketId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (meLoading) return;
    if (!canAccess) {
      router.push(me?.isJudge && eventId ? `/admin/${eventId}/mats` : '/');
    }
  }, [meLoading, canAccess, me?.isJudge, eventId, router]);

  const {
    data: brackets,
    loading,
    refetch,
  } = useAsyncResource(() => getBracketsByEvent(eventId), [eventId], {
    enabled: Boolean(eventId) && canAccess,
  });

  const { data: eventData, refetch: refetchEvent } = useEvent(eventId);
  const { data: eventRegistrations } = useEventRegistrations(eventId);
  const { data: competitionRegistrations } =
    useCompetitionRegistrations(eventId);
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

  const handlePrintBracket = async (
    bracket: BracketDto,
    title: string,
    meta: string,
  ) => {
    setPrintingId(bracket.id);
    try {
      await printBracket({ title, meta, bracket });
    } catch {
      notify.error('Не удалось открыть печать', {
        description: 'Разрешите всплывающие окна и попробуйте ещё раз.',
      });
    } finally {
      setPrintingId(null);
    }
  };

  const closeFullscreen = useCallback(() => {
    setFullscreenBracketId(null);
  }, []);

  const list: BracketDto[] = useMemo(() => brackets || [], [brackets]);

  const disciplines = useMemo(() => {
    const set = new Set(
      list.map((b) => b.weightCategory.discipline.displayName),
    );
    return set.size > 1;
  }, [list]);

  /** Category label + unique filter key per bracket. */
  const categories = useMemo(() => {
    return list.map((b) => {
      const shortParts = [
        disciplines ? b.weightCategory.discipline.displayName : null,
        b.weightCategory.ageGroup.name,
        `${b.weightCategory.label} кг`,
        genderShort(b.weightCategory.gender),
      ].filter(Boolean);

      return {
        id: b.id,
        key: `${b.weightCategory.discipline.displayName}|${b.weightCategory.ageGroup.name}|${b.weightCategory.gender}|${b.weightCategory.label}`,
        shortLabel: shortParts.join(' · '),
        label: `${b.weightCategory.discipline.displayName} — ${b.weightCategory.ageGroup.name} — ${
          b.weightCategory.gender === 'MALE' ? 'Мужчины' : 'Женщины'
        } — ${b.weightCategory.label} кг`,
      };
    });
  }, [list, disciplines]);

  const matOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const bracket of list) {
      for (const fight of bracket.fights) {
        if (fight.mat?.id) map.set(fight.mat.id, fight.mat.name);
      }
    }
    return [...map.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  }, [list]);

  const visibleList = useMemo(() => {
    let next =
      categoryFilter === 'all'
        ? list
        : list.filter(
            (b) =>
              categories.find((c) => c.id === b.id)?.key === categoryFilter,
          );

    const q = athleteQuery.trim().toLowerCase();
    if (q) {
      next = next.filter((b) =>
        b.fights.some((f) => {
          const hay = [f.participant1, f.participant2]
            .filter(Boolean)
            .map((p) =>
              [p!.lastName, p!.firstName, p!.middleName, p!.organization]
                .filter(Boolean)
                .join(' ')
                .toLowerCase(),
            )
            .join(' ');
          return hay.includes(q);
        }),
      );
    }

    if (matFilter !== 'all') {
      next = next.filter((b) =>
        b.fights.some((f) => f.mat?.id === matFilter),
      );
    }

    return next;
  }, [list, categoryFilter, categories, athleteQuery, matFilter]);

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
  const bracketsBlockedBy =
    list.length > 0
      ? []
      : checkItems.filter((item) => !item.done).map((item) => item.label);
  const bracketsLocked = bracketsBlockedBy.length > 0 || setupLocked;

  const chipClass = (active: boolean) =>
    cn(
      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
      active
        ? 'border-transparent bg-[var(--main-blue)] text-white'
        : 'border-border bg-card text-muted-foreground hover:text-foreground',
    );

  if (meLoading || !canAccess) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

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
        Сформированные сетки по весовым категориям. Статусы и составы боёв
        обновляются по ходу соревнования.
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

      {list.length > 0 ? (
        <div className="mb-6 space-y-3">
          <SearchInput
            value={athleteQuery}
            onChange={(e) => setAthleteQuery(e.target.value)}
            onClear={() => setAthleteQuery('')}
            placeholder="Найти спортсмена"
            aria-label="Поиск спортсмена в сетках"
            wrapperClassName="w-full"
          />

          {list.length > 1 || matOptions.length > 0 ? (
            <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between lg:gap-3">
              {list.length > 1 ? (
                <div className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 pb-0.5 lg:flex-wrap lg:overflow-visible">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={cn(chipClass(categoryFilter === 'all'), 'shrink-0')}
                  >
                    Все ({list.length})
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategoryFilter(c.key)}
                      className={cn(
                        chipClass(categoryFilter === c.key),
                        'max-w-[14rem] shrink-0 truncate',
                      )}
                      title={c.label}
                    >
                      {c.shortLabel}
                    </button>
                  ))}
                </div>
              ) : (
                <div />
              )}

              {matOptions.length > 0 ? (
                <div className="-mx-1 flex shrink-0 gap-1.5 overflow-x-auto px-1 pb-0.5 lg:flex-wrap lg:justify-end lg:overflow-visible">
                  <span className="shrink-0 self-center text-xs font-medium text-muted-foreground">
                    Ковёр
                  </span>
                  <button
                    type="button"
                    onClick={() => setMatFilter('all')}
                    className={cn(chipClass(matFilter === 'all'), 'shrink-0')}
                  >
                    Все
                  </button>
                  {matOptions.map((mat) => (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => setMatFilter(mat.id)}
                      className={cn(chipClass(matFilter === mat.id), 'shrink-0')}
                    >
                      {mat.name}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
        </div>
      )}

      {!loading && visibleList.length === 0 && list.length > 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Ничего не найдено по текущим фильтрам.
        </p>
      ) : null}

      {!loading && visibleList.length > 0 && (
        <div className="space-y-4">
          {visibleList.map((bracket) => {
            const progress = bracketProgress(bracket);
            const allDone =
              progress.total > 0 && progress.completed === progress.total;
            const winnerName = (() => {
              if (!allDone) return null;
              const finalFight =
                [...bracket.fights]
                  .sort((a, b) => b.round - a.round)
                  .find((f) => f.isFinal) ??
                [...bracket.fights].sort((a, b) => b.round - a.round)[0];
              const w = finalFight?.winner;
              return w
                ? [w.lastName, w.firstName].filter(Boolean).join(' ')
                : null;
            })();
            const isCollapsed = collapsedDone[bracket.id] ?? false;
            const category = categories.find((c) => c.id === bracket.id);
            const categoryLabel = category?.label ?? '';
            const progressMeta = [
              `${progress.completed}/${progress.total} завершено`,
              progress.live > 0 ? `идут: ${progress.live}` : null,
              `сетка ${bracket.bracketSize}`,
              bracket.startTime
                ? `начало: ${new Date(bracket.startTime).toLocaleString('ru-RU')}`
                : null,
            ]
              .filter(Boolean)
              .join(' · ');
            const printMeta = allDone && winnerName
              ? `Победитель: ${winnerName} · ${progressMeta}`
              : progressMeta;
            const isPrinting = printingId === bracket.id;

            return (
              <Card key={bracket.id} className="gap-0 py-0 shadow-sm">
                <CardContent className="p-4 sm:p-6">
                <div className="mb-4 flex min-w-0 items-start gap-3">
                  <div className="min-w-0 flex-1">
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
                          <span className="block truncate text-xl font-bold tracking-tight">
                            {categoryLabel}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-300">
                            <Trophy className="h-3.5 w-3.5" aria-hidden />
                            Победитель: {winnerName}
                          </span>
                        </span>
                      </button>
                    ) : (
                      <>
                        <h2 className="truncate text-xl font-bold tracking-tight">
                          {categoryLabel}
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {progressMeta}
                        </p>
                      </>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => setFullscreenBracketId(bracket.id)}
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Полный экран</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      disabled={isPrinting}
                      onClick={() =>
                        void handlePrintBracket(
                          bracket,
                          categoryLabel,
                          printMeta,
                        )
                      }
                    >
                      {isPrinting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Printer className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline">Печать</span>
                    </Button>
                  </div>
                </div>
                {!(allDone && winnerName && isCollapsed) ? (
                  <div className="overflow-x-auto">
                    <BracketVisualization
                      bracket={bracket}
                      highlightQuery={athleteQuery}
                      highlightMatId={
                        matFilter === 'all' ? null : matFilter
                      }
                      onFightClick={(fightId) => {
                        router.push(`/admin/${eventId}/fights/${fightId}`);
                      }}
                    />
                  </div>
                ) : null}
                </CardContent>
              </Card>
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

      {fullscreenBracketId
        ? (() => {
            const fsBracket = list.find((b) => b.id === fullscreenBracketId);
            if (!fsBracket) return null;
            const category = categories.find((c) => c.id === fsBracket.id);
            const progress = bracketProgress(fsBracket);
            const allDone =
              progress.total > 0 && progress.completed === progress.total;
            const winnerFight = allDone
              ? fsBracket.fights.find((f) => f.isFinal) ??
                fsBracket.fights.find(
                  (f) =>
                    f.round ===
                    Math.max(...fsBracket.fights.map((x) => x.round)),
                )
              : null;
            const winner = winnerFight?.winner;
            const winnerName = winner
              ? [winner.lastName, winner.firstName].filter(Boolean).join(' ')
              : null;
            const progressMeta = [
              `${progress.completed}/${progress.total} завершено`,
              progress.live > 0 ? `идут: ${progress.live}` : null,
              `сетка ${fsBracket.bracketSize}`,
            ]
              .filter(Boolean)
              .join(' · ');
            const meta =
              allDone && winnerName
                ? `Победитель: ${winnerName} · ${progressMeta}`
                : progressMeta;

            return (
              <BracketFullscreen
                bracket={fsBracket}
                title={category?.label ?? ''}
                meta={meta}
                highlightQuery={athleteQuery}
                highlightMatId={matFilter === 'all' ? null : matFilter}
                onClose={closeFullscreen}
                onFightClick={(fightId) => {
                  closeFullscreen();
                  router.push(`/admin/${eventId}/fights/${fightId}`);
                }}
              />
            );
          })()
        : null}
    </div>
  );
}
