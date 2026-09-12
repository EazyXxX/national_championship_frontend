"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Circle,
  CircleCheck,
  Lock,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { StatsLink } from "@/features/stats-link";
import type { StageInfo } from "../lib/stages";

const STATE_META: Record<
  StageInfo["state"],
  {
    label: string;
    icon: typeof Circle;
    className: string;
    accent: string;
    hover: string;
  }
> = {
  done: {
    label: "Готово",
    icon: CheckCircle2,
    className:
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    accent: "border-l-emerald-500/70",
    hover:
      "hover:border-emerald-500/55 hover:bg-emerald-500/[0.1] dark:hover:border-emerald-400/60 dark:hover:bg-emerald-500/[0.14]",
  },
  available: {
    label: "Доступно",
    icon: CircleCheck,
    className:
      "bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/30",
    accent: "border-l-blue-500/70",
    hover:
      "hover:border-blue-500/55 hover:bg-blue-500/[0.1] dark:hover:border-blue-400/60 dark:hover:bg-blue-500/[0.14]",
  },
  blocked: {
    label: "Нужны действия",
    icon: AlertCircle,
    className:
      "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30",
    accent: "border-l-amber-500/70",
    hover:
      "hover:border-amber-500/55 hover:bg-amber-500/[0.1] dark:hover:border-amber-400/60 dark:hover:bg-amber-500/[0.14]",
  },
  locked: {
    label: "Заблокировано",
    icon: Lock,
    className:
      "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25",
    accent: "border-l-zinc-400/50",
    hover: "",
  },
};

export function StageChecklist({
  stages,
  onCtaClick,
  eventId,
}: {
  stages: StageInfo[];
  /** Optional callback when the CTA is clicked instead of navigated. */
  onCtaClick?: (stage: StageInfo) => void;
  /** Если задан — под описанием этапов показывается ссылка на статистику. */
  eventId?: string;
}) {
  // Align card dividers: we measure the tallest description and use it as the
  // min-height for every description block, so all dividers sit at the same
  // level (the longest description) without truncating shorter ones.
  const descriptionRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const [descriptionMinHeight, setDescriptionMinHeight] = useState<
    number | undefined
  >(undefined);

  useLayoutEffect(() => {
    const measure = () => {
      if (window.matchMedia("(max-width: 639px)").matches) {
        setDescriptionMinHeight(undefined);
        return;
      }
      let max = 0;
      const refs = descriptionRefs.current;
      for (let i = 0; i < refs.length; i++) {
        const el = refs[i];
        if (el) max = Math.max(max, el.getBoundingClientRect().height);
      }
      setDescriptionMinHeight(max > 0 ? max : undefined);
    };

    measure();

    const observer = new ResizeObserver(measure);
    descriptionRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    window.addEventListener("resize", measure);
    document.fonts?.ready
      .then(() => measure())
      .catch(() => {});

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [stages]);

  const doneCount = stages.filter((s) => s.state === "done").length;
  const progressPct =
    stages.length > 0 ? Math.round((doneCount / stages.length) * 100) : 0;

  return (
    <div className="mb-8">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold">Этапы соревнования</h2>
        <span className="text-sm text-muted-foreground">
          Готово: {doneCount} из {stages.length}
        </span>
      </div>
      <div
        className="mb-4 flex h-1.5 w-full gap-1"
        role="progressbar"
        aria-valuenow={progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Прогресс подготовки соревнования"
      >
        {stages.map((stage) => {
          const isDone = stage.state === "done";
          const isCurrent = stage.isCurrent;
          return (
            <div
              key={stage.id}
              title={`${stage.number}. ${stage.title}`}
              className={cn(
                "h-full min-w-0 flex-1 rounded-full transition-colors duration-500",
                isDone
                  ? "bg-[var(--main-blue)]"
                  : isCurrent
                    ? "bg-[var(--main-blue)]/35 dark:bg-[var(--main-blue)]/35"
                    : "bg-foreground/10 dark:bg-white/10",
              )}
            />
          );
        })}
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Этапы выполняются последовательно. «Управление» и «Взвешивание» можно
        выполнять одновременно. Следующий этап станет доступен автоматически,
        когда будут выполнены необходимые условия.
      </p>
      {eventId ? <StatsLink eventId={eventId} className="mb-4" /> : null}

      <ol className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stages.map((stage, index) => {
          const meta = STATE_META[stage.state];
          const Icon = meta.icon;
          const isLocked = stage.state === "locked";
          const isDone = stage.state === "done";
          const isBlocked = stage.state === "blocked";
          const hasMissing = !isLocked && stage.missing.length > 0;
          const isFinish = stage.id === "finish";
          // Blocked stages show the amber "missing" list and a disabled CTA
          // (they are not actionable yet). A finished event's "finish" stage
          // is done, so its CTA must not offer to end the event again.
          const ctaDisabled = isBlocked || (isFinish && isDone);
          const ctaButtonClasses = cn(
            "h-8 w-full shrink-0 gap-1 px-2.5 sm:w-48",
            (isDone || isBlocked) &&
              "border-zinc-300 bg-zinc-100 text-zinc-700 hover:bg-zinc-200 disabled:pointer-events-auto dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600",
            !isDone && !isBlocked && isFinish &&
              "bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)]",
            !isDone && !isBlocked && !isFinish &&
              "bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)]",
          );
          return (
            <li key={stage.id} className="flex">
              <div
                className={cn(
                  "flex h-full w-full flex-col rounded-lg border p-4 shadow-sm transition-colors",
                  stage.isCurrent
                    ? "border-blue-500/60 bg-blue-500/[0.07] shadow-md hover:border-blue-500/80 hover:bg-blue-500/[0.1] dark:border-blue-400/60 dark:bg-blue-500/[0.09] dark:hover:border-blue-400/80 dark:hover:bg-blue-500/[0.13]"
                    : isLocked
                      ? "border-border/60 bg-card opacity-70 dark:bg-zinc-800"
                      : cn(
                          "border-border/60 border-l-4 bg-card dark:bg-zinc-800",
                          meta.accent,
                          meta.hover,
                        ),
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="flex min-w-0 flex-1 items-start gap-2 font-semibold">
                    <span className="shrink-0 text-muted-foreground">
                      {stage.number}.
                    </span>
                    <span className="text-pretty">{stage.title}</span>
                  </h3>
                  <span
                    className={cn(
                      "inline-flex max-w-[9.5rem] shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium sm:max-w-none sm:text-xs",
                      meta.className,
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{meta.label}</span>
                  </span>
                </div>

                <p
                  ref={(el) => {
                    descriptionRefs.current[index] = el;
                  }}
                  className="mt-2 pb-3 text-sm leading-relaxed text-muted-foreground"
                  style={
                    descriptionMinHeight
                      ? { minHeight: descriptionMinHeight }
                      : undefined
                  }
                >
                  {stage.description}
                </p>

                <div
                  className="h-px w-full bg-foreground/10 dark:bg-white/10"
                  aria-hidden
                />

                <div className="flex min-h-[3.5rem] flex-1 flex-col gap-3 pt-3">
                  {hasMissing ? (
                    <ul className="space-y-1 pb-1 text-xs text-amber-700 dark:text-amber-300">
                      {stage.missing.map((reason) => (
                        <li
                          key={reason}
                          className="flex items-start gap-1.5"
                        >
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span className="whitespace-pre-line">{reason}</span>
                        </li>
                      ))}
                    </ul>
                  ) : isDone ? (
                    <p className="text-xs text-muted-foreground/70">
                      Этап выполнен.
                    </p>
                  ) : !isLocked ? (
                    <p className="text-xs text-muted-foreground/70">
                      Можно переходить к этому этапу.
                    </p>
                  ) : null}

                  {!isLocked ? (
                    <div className="mt-auto flex items-center justify-end">
                      {onCtaClick ? (
                        <Button
                          type="button"
                          disabled={ctaDisabled}
                          onClick={
                            ctaDisabled
                              ? undefined
                              : () => onCtaClick?.(stage)
                          }
                          size="sm"
                          className={ctaButtonClasses}
                        >
                          {stage.ctaLabel}
                          {!isDone && !isBlocked ? (
                            <ArrowRight className="h-3.5 w-3.5" />
                          ) : null}
                        </Button>
                      ) : (
                        <Button
                          disabled={ctaDisabled}
                          asChild={!ctaDisabled}
                          size="sm"
                          className={ctaButtonClasses}
                        >
                          {ctaDisabled ? (
                            <>
                              {stage.ctaLabel}
                              {!isDone && !isBlocked ? (
                                <ArrowRight className="h-3.5 w-3.5" />
                              ) : null}
                            </>
                          ) : (
                            <Link href={stage.href}>
                              {stage.ctaLabel}
                              {!isDone && !isBlocked ? (
                                <ArrowRight className="h-3.5 w-3.5" />
                              ) : null}
                            </Link>
                          )}
                        </Button>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function CancelledEventNotice() {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-lg border border-red-300 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950/30">
      <Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
      <div>
        <p className="font-semibold">Соревнование отменено</p>
        <p className="text-sm text-muted-foreground">
          Управление этапами недоступно. Действия с событием — на его
          странице.
        </p>
      </div>
    </div>
  );
}

export function FinishedEventNotice() {
  return (
    <div className="mb-6 flex items-start gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <div className="min-w-0">
        <p className="font-semibold">Соревнование завершено</p>
        <p className="text-sm text-muted-foreground">
          Все бои проведены. Таблицы участников и грамоты — в разделе
          «Награждение».
        </p>
      </div>
      <ArrowRight className="ml-auto hidden h-4 w-4 text-muted-foreground sm:block" />
    </div>
  );
}
