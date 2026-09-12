"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { notify } from "@/shared/ui/notify";
import { Button } from "@/shared/ui/button";
import { BackToStagesLink } from "@/features/back-to-stages";
import { SearchInput } from "@/shared/ui/search-input";
import { Card, CardContent } from "@/shared/ui/card";
import { BracketVisualization } from "@/entities/bracket";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import {
  AlertCircle,
  CheckCircle2,
  CircleAlert,
  LayoutGrid,
  Loader2,
  Lock,
  Maximize2,
  Printer,
  Trophy,
} from "lucide-react";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import {
  generateBrackets,
  getBracketsByEvent,
  useMatsByEvent,
  type BracketDto,
} from "@/entities/bracket";
import { startEvent, useEvent, useEventRegistrations } from "@/entities/event";
import { useCompetitionRegistrations } from "@/entities/participant";
import { isPlatformAdmin, useMe } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { cn } from "@/shared/lib/utils";
import { Loader } from "@/shared/ui/loader";
import { StatGrid } from "@/shared/ui/stat-card";
import { bracketCheckItems } from "../lib/stages";
import { printBracket } from "../lib/printBracket";
import { BracketFullscreen } from "./BracketFullscreen";
import { BracketOverview } from "./BracketOverview";

function genderShort(gender: string): string {
  return gender === "MALE" ? "М" : gender === "FEMALE" ? "Ж" : gender;
}

function bracketProgress(bracket: BracketDto) {
  const actionable = bracket.fights.filter(
    (f) => !(f.isBye && (!f.participant1 || !f.participant2)),
  );
  const total = actionable.length;
  const completed = actionable.filter((f) => f.status === "COMPLETED").length;
  const live = actionable.filter(
    (f) => f.status === "IN_PROGRESS" || f.status === "PAUSED",
  ).length;
  return { total, completed, live };
}

export default function BracketsBoard() {
  const params = useParams();
  const eventId = params?.id as string;
  const router = useRouter();
  const { me, loading: meLoading } = useMe();
  const canAccess = isPlatformAdmin(me);
  // Добавить состояние для мобильного режима
  const [isMobile, setIsMobile] = useState(false);
  // Определение мобильного режима
  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  const [isGenerateDialogOpen, setIsGenerateDialogOpen] = useState(false);
  const [isStartDialogOpen, setIsStartDialogOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [starting, setStarting] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [matFilter, setMatFilter] = useState<string>("all");
  const [athleteQuery, setAthleteQuery] = useState("");
  // Десктоп: отдельные сетки свёрнуты по умолчанию — сверху видна
  // общая сетка соревнования, а детали разворачиваются по клику.
  const [collapsedBrackets, setCollapsedBrackets] = useState<
    Record<string, boolean>
  >({});
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [fullscreenBracketId, setFullscreenBracketId] = useState<string | null>(
    null,
  );
  const [overviewOpen, setOverviewOpen] = useState(false);

  useEffect(() => {
    if (meLoading) return;
    if (!canAccess) {
      router.push(me?.isJudge && eventId ? `/admin/${eventId}/mats` : "/");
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
      notify.success("Сетки сформированы");
      setIsGenerateDialogOpen(false);
      await refetch();
      await refetchEvent();
    } catch (error) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : "Ошибка при формировании сеток",
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleStart = async () => {
    setStarting(true);
    try {
      await startEvent(eventId);
      notify.success("Соревнование начато");
      setIsStartDialogOpen(false);
      await refetchEvent();
    } catch (error) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : "Ошибка при начале соревнования",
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
      notify.error("Не удалось открыть печать", {
        description: "Разрешите всплывающие окна и попробуйте ещё раз.",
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
        shortLabel: shortParts.join(" · "),
        label: `${b.weightCategory.discipline.displayName} — ${b.weightCategory.ageGroup.name} — ${
          b.weightCategory.gender === "MALE" ? "Мужчины" : "Женщины"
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
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  }, [list]);

  const visibleList = useMemo(() => {
    let next =
      categoryFilter === "all"
        ? list
        : list.filter(
            (b) =>
              categories.find((c) => c.id === b.id)?.key === categoryFilter,
          );

    // Поиск спортсмена не скрывает категории: он подсвечивает совпадения
    // внутри сетки (см. highlightQuery в BracketVisualization).
    if (matFilter !== "all") {
      next = next.filter((b) => b.fights.some((f) => f.mat?.id === matFilter));
    }

    return next;
  }, [list, categoryFilter, categories, matFilter]);

  // Общая статистика по соревнованию — сводка по всем сеткам.
  // Считаем по «реальным» боям (без авто-проходов), как и прогресс сетки.
  const competitionStats = useMemo(() => {
    let total = 0;
    let completed = 0;
    let live = 0;
    let finishedBrackets = 0;
    for (const bracket of list) {
      const progress = bracketProgress(bracket);
      total += progress.total;
      completed += progress.completed;
      live += progress.live;
      if (progress.total > 0 && progress.completed === progress.total) {
        finishedBrackets += 1;
      }
    }
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, live, finishedBrackets, percent };
  }, [list]);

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
      "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
      active
        ? "border-transparent bg-[var(--main-blue)] text-white"
        : "border-border bg-card text-muted-foreground hover:text-foreground",
    );

  if (meLoading || !canAccess) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  const actions = (
    <>
      {list.length > 0 ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => setOverviewOpen(true)}
          className="shrink-0 gap-1.5"
        >
          <LayoutGrid className="h-4 w-4" />
          Общая сетка
        </Button>
      ) : null}
      {list.length > 0 && !competitionStarted && !isEventOver ? (
        <Button
          onClick={() => setIsStartDialogOpen(true)}
          disabled={loading || starting}
          className="shrink-0 bg-[var(--main-blue)] hover:bg-[var(--secondary-blue)] text-white"
        >
          Начать соревнование
        </Button>
      ) : null}
      <Button
        onClick={() => setIsGenerateDialogOpen(true)}
        disabled={loading || generating || bracketsLocked}
        title={
          setupLocked
            ? "Соревнование начато — сетки менять нельзя"
            : bracketsBlockedBy.length > 0
              ? `Сначала выполните: ${bracketsBlockedBy.join("; ")}`
              : undefined
        }
        className="shrink-0 bg-[var(--main-red)] hover:bg-[var(--secondary-red)] text-white"
      >
        {generating ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Формирование...
          </>
        ) : list.length > 0 ? (
          "Переформировать сетки"
        ) : (
          "Сформировать сетки"
        )}
      </Button>
    </>
  );

  return (
    <div>
      <div className="mb-1 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold sm:text-3xl">Турнирные сетки</h1>
        <div className="brackets-actions-header w-full flex-col gap-2 sm:w-auto sm:flex-row">
          {actions}
        </div>
      </div>
      <BackToStagesLink eventId={eventId} />
      <p
        className={`mt-2 text-sm text-muted-foreground ${setupLocked ? "" : "mb-6"}`}
      >
        Сформированные сетки по весовым категориям. Статусы и составы боёв
        обновляются по ходу соревнования.
      </p>
      {setupLocked ? (
        <p className="mt-2 mb-6 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Соревнование уже начато — турнирные сетки менять нельзя.</span>
        </p>
      ) : null}
      <div className="brackets-actions-under mb-6 w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
        {actions}
      </div>

      {list.length === 0 && !loading ? (
        <div className="mb-6 rounded-lg border bg-card p-4 shadow-sm dark:bg-zinc-800">
          <p className="mb-3 text-sm font-medium">
            {bracketsLocked
              ? "Формирование сеток пока недоступно. Что нужно сделать:"
              : "Можно формировать сетки. Условия:"}
          </p>
          <ul className="space-y-1.5 text-sm">
            {checkItems.map((item) => (
              <li
                key={item.label}
                className={`flex items-start gap-1.5 ${
                  item.done
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-amber-700 dark:text-amber-300"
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
          {!isMobile ? (
            <SearchInput
              value={athleteQuery}
              onChange={(e) => setAthleteQuery(e.target.value)}
              onClear={() => setAthleteQuery("")}
              placeholder="Найти спортсмена"
              aria-label="Поиск спортсмена в сетках"
              wrapperClassName="w-full"
            />
          ) : null}

          {!isMobile && (list.length > 1 || matOptions.length > 0) ? (
            <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between lg:gap-3">
              {list.length > 1 ? (
                <div className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 pb-0.5 lg:flex-wrap lg:overflow-visible">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    className={cn(
                      chipClass(categoryFilter === "all"),
                      "shrink-0",
                    )}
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
                        "max-w-[14rem] shrink-0 truncate",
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
                    onClick={() => setMatFilter("all")}
                    className={cn(chipClass(matFilter === "all"), "shrink-0")}
                  >
                    Все
                  </button>
                  {matOptions.map((mat) => (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => setMatFilter(mat.id)}
                      className={cn(
                        chipClass(matFilter === mat.id),
                        "shrink-0",
                      )}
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

      {!isMobile && !loading && visibleList.length === 0 && list.length > 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Ничего не найдено по текущим фильтрам.
        </p>
      ) : null}

      {/* Сводка по всему соревнованию (общая статистика) — компактная
          карточка, полезна на телефоне: сразу виден масштаб турнира
          и степень его завершённости, без открытия каждой сетки. */}
      {isMobile && list.length > 0 ? (
        <div className="mb-3 rounded-lg border bg-card p-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">Статистика соревнования</span>
            <span className="tabular-nums text-sm font-semibold text-[var(--main-red)]">
              {competitionStats.percent}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-emerald-500 transition-[width]"
              style={{ width: `${competitionStats.percent}%` }}
            />
          </div>
          <StatGrid
            className="mt-3"
            items={[
              { label: "Категорий", value: list.length },
              {
                label: "Боёв пройдено",
                value: competitionStats.completed,
                of: competitionStats.total,
              },
              { label: "Идут сейчас", value: competitionStats.live, tone: "live" },
              {
                label: "Завершено сеток",
                value: competitionStats.finishedBrackets,
                of: list.length,
                tone: "success",
              },
            ]}
          />
        </div>
      ) : null}

      {/* Рендеринг для мобильного режима */}
      {isMobile && list.length > 0 && (
        <div className="space-y-3">
          {list.map((bracket) => {
            const category = categories.find((c) => c.id === bracket.id);
            const progress = bracketProgress(bracket);
            const winnerFight = bracket.fights.find((fight) => fight.isFinal) ?? null;
            const winner = winnerFight?.winner;
            const winnerName = winner
              ? [winner.lastName, winner.firstName, winner.middleName]
                  .filter(Boolean)
                  .join(" ")
              : null;

            const percent =
              progress.total > 0
                ? Math.round((progress.completed / progress.total) * 100)
                : 0;

            return (
              <section key={bracket.id} className="rounded-lg border bg-card shadow-sm">
                <div className="flex items-center gap-3 px-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center justify-between gap-2">
                      <span className="min-w-0 truncate text-sm font-semibold leading-snug">
                        {category?.shortLabel ?? category?.label ?? "Турнирная сетка"}
                      </span>
                      {winnerName ? (
                        <span className="flex min-w-0 shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          <Trophy className="h-3 w-3 shrink-0" aria-hidden />
                          <span className="max-w-[9rem] truncate">{winnerName}</span>
                        </span>
                      ) : (
                        <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                          {progress.completed}/{progress.total}
                        </span>
                      )}
                    </span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1 min-w-8 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-emerald-500"
                          style={{ width: `${percent}%` }}
                        />
                      </span>
                      {progress.live > 0 ? (
                        <span className="shrink-0 text-[11px] font-medium text-sky-700 dark:text-sky-300 tabular-nums">
                          идут: {progress.live}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-1.5"
                    aria-label="Открыть сетку в полном виде"
                    onClick={() => setFullscreenBracketId(bracket.id)}
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Сетка
                  </Button>
                </div>
              </section>
            );
          })}
        </div>
      )}
      {/* Рендеринг для десктопного режима */}
      {!isMobile && !loading && visibleList.length > 0 && (
        <div className="space-y-4">
          {/* На десктопе общая сетка показывается сразу, в потоке страницы;
              отдельные сетки ниже можно разворачивать по клику. */}
          <BracketOverview
            variant="inline"
            brackets={visibleList}
            title="Общая сетка соревнования"
            meta={`Категорий: ${visibleList.length}`}
            onClose={() => {}}
            onFightClick={(fightId) => {
              router.push(`/admin/${eventId}/fights/${fightId}`);
            }}
          />

          <h2 className="pt-2 text-lg font-bold tracking-tight">
            Отдельные сетки
          </h2>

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
                ? [w.lastName, w.firstName].filter(Boolean).join(" ")
                : null;
            })();
            const category = categories.find((c) => c.id === bracket.id);
            const categoryLabel = category?.label ?? "";
            // Десктоп: все отдельные сетки свёрнуты по умолчанию — сверху
            // уже показана общая сетка. Разворачиваются по клику.
            const isCollapsed = collapsedBrackets[bracket.id] ?? true;
            const toggleCollapsed = () =>
              setCollapsedBrackets((prev) => ({
                ...prev,
                [bracket.id]: !isCollapsed,
              }));
            const progressMeta = [
              `${progress.completed}/${progress.total} завершено`,
              progress.live > 0 ? `идут: ${progress.live}` : null,
              `сетка ${bracket.bracketSize}`,
              bracket.startTime
                ? `начало: ${new Date(bracket.startTime).toLocaleString("ru-RU")}`
                : null,
            ]
              .filter(Boolean)
              .join(" · ");
            const printMeta =
              allDone && winnerName
                ? `Победитель: ${winnerName} · ${progressMeta}`
                : progressMeta;
            const isPrinting = printingId === bracket.id;

            return (
              <Card key={bracket.id} className="gap-0 py-0 shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  <div className="mb-4 flex min-w-0 items-start gap-3">
                    <button
                      type="button"
                      onClick={toggleCollapsed}
                      aria-expanded={!isCollapsed}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="flex w-full items-baseline gap-2">
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {isCollapsed ? "▸" : "▾"}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-xl font-bold tracking-tight">
                            {categoryLabel}
                          </span>
                          {allDone && winnerName ? (
                            <span className="inline-flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-300">
                              <Trophy className="h-3.5 w-3.5" aria-hidden />
                              Победитель: {winnerName}
                            </span>
                          ) : (
                            <span className="mt-1 block text-sm text-muted-foreground">
                              {progressMeta}
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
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
                  {!isCollapsed ? (
                    <div className="overflow-x-auto">
                      <BracketVisualization
                        bracket={bracket}
                        highlightQuery={athleteQuery}
                        highlightMatId={matFilter === "all" ? null : matFilter}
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
        description={
          <>
            <p className="mb-2 text-sm text-muted-foreground">
              Будет создана олимпийская система сеток по весовым категориям из
              взвешенных спортсменов.
            </p>
            <p className="text-sm text-muted-foreground">Убедитесь, что:</p>
            <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
              <li>Добавлены ковры и назначены судьи хотя бы на один ковёр</li>
              <li>Проведено взвешивание спортсменов</li>
            </ul>
            {list.length > 0 ? (
              <p className="mt-3 flex items-start gap-2 text-sm text-amber-700 dark:text-amber-300">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                Существующие сетки будут заменены.
              </p>
            ) : null}
          </>
        }
        confirmLabel="Сформировать"
        pending={generating}
        onConfirm={() => void handleGenerate()}
      />

      <ConfirmModal
        open={isStartDialogOpen}
        onOpenChange={setIsStartDialogOpen}
        title="Начало соревнования"
        description={
          <>
            <p>
              После начала нельзя будет менять участников и турнирные сетки.
            </p>
            <p className="mt-3 flex items-start gap-2 font-medium text-amber-700 dark:text-amber-300">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              Это действие нельзя отменить.
            </p>
          </>
        }
        confirmLabel="Начать соревнование"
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
              ? (fsBracket.fights.find((f) => f.isFinal) ??
                fsBracket.fights.find(
                  (f) =>
                    f.round ===
                    Math.max(...fsBracket.fights.map((x) => x.round)),
                ))
              : null;
            const winner = winnerFight?.winner;
            const winnerName = winner
              ? [winner.lastName, winner.firstName].filter(Boolean).join(" ")
              : null;
            const progressMeta = [
              `${progress.completed}/${progress.total} завершено`,
              progress.live > 0 ? `идут: ${progress.live}` : null,
              `сетка ${fsBracket.bracketSize}`,
            ]
              .filter(Boolean)
              .join(" · ");
            const meta =
              allDone && winnerName
                ? `Победитель: ${winnerName} · ${progressMeta}`
                : progressMeta;

            return (
              <BracketFullscreen
                bracket={fsBracket}
                title={category?.label ?? ""}
                meta={meta}
                highlightQuery={athleteQuery}
                highlightMatId={matFilter === "all" ? null : matFilter}
                onClose={closeFullscreen}
                onFightClick={(fightId) => {
                  closeFullscreen();
                  router.push(`/admin/${eventId}/fights/${fightId}`);
                }}
              />
            );
          })()
        : null}

      {overviewOpen && list.length > 0 ? (
        <BracketOverview
          brackets={list}
          title="Общая сетка соревнования"
          meta={`Категорий: ${list.length} · ${competitionStats.completed}/${competitionStats.total} боёв · ${competitionStats.percent}%`}
          onClose={() => setOverviewOpen(false)}
          onFightClick={(fightId) => {
            setOverviewOpen(false);
            router.push(`/admin/${eventId}/fights/${fightId}`);
          }}
        />
      ) : null}
    </div>
  );
}
