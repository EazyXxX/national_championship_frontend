"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { notify } from "@/shared/ui/notify";
import { Button } from "@/shared/ui/button";
import { BackToStagesLink } from "@/features/back-to-stages";
import { StatsLink } from "@/features/stats-link";
import { SearchInput } from "@/shared/ui/search-input";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import {
  AlertCircle,
  CheckCircle2,
  CircleAlert,
  LayoutGrid,
  Loader2,
  Lock,
} from "lucide-react";
import {
  generateBrackets,
  useBracketsByEvent,
  useMatsByEvent,
  bracketProgress,
  competitionStatsFromBrackets,
  bracketGenerationWarnings,
  notifyBracketGenerationWarnings,
  type BracketDto,
} from "@/entities/bracket";
import {
  eventLockHeadline,
  eventStageLock,
  startEvent,
  useEvent,
  useEventRegistrations,
} from "@/entities/event";
import {
  useCompetitionRegistrations,
  isSamePersonAsCompetitionReg,
} from "@/entities/participant";
import { isPlatformAdmin, useMe } from "@/entities/user";
import { notifyApiError } from "@/shared/api/notifyError";
import { cn } from "@/shared/lib/utils";
import { AdminBoardSkeleton } from "@/shared/ui/admin-board-skeleton";
import { bracketCheckItems } from "../lib/stages";
import { printBracket } from "../lib/printBracket";
import {
  buildCategoryOptions,
  collectMatOptions,
  filterBrackets,
  hasMultipleDisciplines,
} from "../lib/bracket-view";
import { BracketFullscreen } from "./BracketFullscreen";
import { BracketOverview } from "./BracketOverview";
import { BracketListCard, BracketSummaryCard } from "./bracket-cards";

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
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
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
  } = useBracketsByEvent(eventId, {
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
      const summary = await generateBrackets(eventId);
      const warnings = bracketGenerationWarnings(summary);
      if (warnings.length > 0) {
        // Часть категорий осталась без сетки: говорим об этом прямо, а не
        // рапортуем об успехе, за которым пропало полсоревнования.
        notifyBracketGenerationWarnings(warnings);
      } else {
        notify.success("Сетки сформированы");
      }
      setIsGenerateDialogOpen(false);
      await refetch();
      await refetchEvent();
    } catch (error) {
      notifyApiError(error, "Не удалось сформировать сетки");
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
      notifyApiError(error, "Не удалось начать соревнование");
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

  const disciplines = useMemo(() => hasMultipleDisciplines(list), [list]);

  /** Опции категорий: метка и уникальный ключ фильтра по каждой сетке. */
  const categories = useMemo(
    () => buildCategoryOptions(list, disciplines),
    [list, disciplines],
  );

  const matOptions = useMemo(() => collectMatOptions(list), [list]);

  // Поиск спортсмена не скрывает категории: он подсвечивает совпадения
  // внутри сетки (см. highlightQuery в BracketVisualization).
  const visibleList = useMemo(
    () => filterBrackets(list, categories, categoryFilter, matFilter),
    [list, categories, categoryFilter, matFilter],
  );

  // Общая статистика по соревнованию — сводка по всем сеткам.
  // Считаем по «реальным» боям (без авто-проходов), как и прогресс сетки.
  const competitionStats = useMemo(
    () => competitionStatsFromBrackets(list),
    [list],
  );

  const lock = eventStageLock(eventData);
  const setupLocked = lock.bracketsLocked;
  const totalRegistrations = eventRegistrations?.length || 0;
  const weighedCount = competitionRegistrations?.length || 0;

  /** Регистраций на событие ещё без записи взвешивания. */
  const pendingWeighCount = useMemo(
    () =>
      (eventRegistrations ?? []).filter(
        (eventReg) =>
          !(competitionRegistrations ?? []).some((compReg) =>
            isSamePersonAsCompetitionReg(eventReg, compReg),
          ),
      ).length,
    [eventRegistrations, competitionRegistrations],
  );

  const checkItems = bracketCheckItems({
    event: eventData || null,
    mats: mats || [],
    eventJudges: [],
    registrations: totalRegistrations,
    weighed: weighedCount,
    pendingWeigh: pendingWeighCount,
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
    return <AdminBoardSkeleton />;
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
      {list.length > 0 && !setupLocked ? (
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
            ? `${eventLockHeadline(lock)} — сетки менять нельзя`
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
        className={`mt-2 text-sm text-muted-foreground ${setupLocked ? "" : "mb-2"}`}
      >
        Сформированные сетки по весовым категориям. Статусы и составы боёв
        обновляются по ходу соревнования. Общая сетка всех категорий — на весь
        экран по кнопке «Общая сетка».
      </p>
      {setupLocked ? (
        <p className="mt-2 mb-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {eventLockHeadline(lock)} — турнирные сетки менять нельзя.
          </span>
        </p>
      ) : null}
      <StatsLink eventId={eventId} className="mb-6" />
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

      {/* Рендеринг для мобильного режима */}
      {isMobile && list.length > 0 && (
        <div className="space-y-3">
          {list.map((bracket) => (
            <BracketSummaryCard
              key={bracket.id}
              bracket={bracket}
              category={categories.find((c) => c.id === bracket.id)}
              onOpen={() => setFullscreenBracketId(bracket.id)}
            />
          ))}
        </div>
      )}
      {/* Рендеринг для десктопного режима */}
      {!isMobile && !loading && visibleList.length > 0 && (
        <div className="space-y-4">
          {visibleList.map((bracket) => {
            // Десктоп: сетки свёрнуты по умолчанию, разворачиваются по клику.
            // Общая сетка всех категорий — по кнопке «Общая сетка».
            const isCollapsed = collapsedBrackets[bracket.id] ?? true;
            const category = categories.find((c) => c.id === bracket.id);
            return (
              <BracketListCard
                key={bracket.id}
                bracket={bracket}
                categoryLabel={category?.label ?? ""}
                collapsed={isCollapsed}
                onToggleCollapsed={() =>
                  setCollapsedBrackets((prev) => ({
                    ...prev,
                    [bracket.id]: !isCollapsed,
                  }))
                }
                onOpenFullscreen={() => setFullscreenBracketId(bracket.id)}
                onPrint={(title, meta) =>
                  void handlePrintBracket(bracket, title, meta)
                }
                printing={printingId === bracket.id}
                highlightQuery={athleteQuery}
                highlightMatId={matFilter === "all" ? null : matFilter}
                onFightClick={(fightId) => {
                  router.push(`/admin/${eventId}/fights/${fightId}`);
                }}
              />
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

      {overviewOpen && visibleList.length > 0 ? (
        <BracketOverview
          brackets={visibleList}
          title="Общая сетка соревнования"
          meta={`Категорий: ${visibleList.length} · ${competitionStats.completed}/${competitionStats.total} боёв · ${competitionStats.percent}%`}
          highlightQuery={athleteQuery}
          highlightMatId={matFilter === "all" ? null : matFilter}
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
