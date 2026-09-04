"use client";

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
import type { StageInfo } from "../lib/stages";

const STATE_META: Record<
  StageInfo["state"],
  { label: string; icon: typeof Circle; className: string; accent: string }
> = {
  done: {
    label: "Готово",
    icon: CheckCircle2,
    className:
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    accent: "border-l-emerald-500/70",
  },
  available: {
    label: "Доступно",
    icon: CircleCheck,
    className:
      "bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/30",
    accent: "border-l-blue-500/70",
  },
  blocked: {
    label: "Не готово",
    icon: AlertCircle,
    className:
      "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30",
    accent: "border-l-amber-500/70",
  },
  locked: {
    label: "Заблокировано",
    icon: Lock,
    className:
      "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25",
    accent: "border-l-zinc-400/50",
  },
};

export function StageChecklist({
  stages,
  onCtaClick,
}: {
  stages: StageInfo[];
  /** Optional callback when the CTA is clicked instead of navigated. */
  onCtaClick?: (stage: StageInfo) => void;
}) {
  const doneCount = stages.filter((s) => s.state === "done").length;
  const progressPct = Math.round((doneCount / stages.length) * 100);

  return (
    <div className="mb-8">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold">Этапы соревнования</h2>
        <span className="text-sm text-muted-foreground">
          Готово: {doneCount} из {stages.length}
        </span>
      </div>
      <div
        className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10 dark:bg-white/10"
        role="progressbar"
        aria-valuenow={progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Прогресс подготовки соревнования"
      >
        <div
          className="h-full rounded-full bg-[var(--main-blue)] transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Этапы выполняются последовательно. «Управление» и «Взвешивание» можно
        выполнять одновременно. Следующий этап станет доступен автоматически,
        когда будут выполнены необходимые условия.
      </p>
      <ol className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stages.map((stage) => {
          const meta = STATE_META[stage.state];
          const Icon = meta.icon;
          const isLocked = stage.state === "locked";
          const isDone = stage.state === "done";
          const isBlocked = stage.state === "blocked";
          const hasMissing = !isLocked && stage.missing.length > 0;
          const isFinish = stage.id === "finish";
          return (
            <li key={stage.id} className="flex">
              <div
                className={cn(
                  "flex h-full w-full flex-col rounded-lg border p-4 shadow-sm transition-colors dark:bg-zinc-800",
                  stage.isCurrent
                    ? "border-2 border-blue-500 bg-blue-500/[0.08] ring-2 ring-blue-500/30 dark:border-blue-400 dark:bg-blue-500/[0.1] dark:ring-blue-400/30"
                    : isLocked
                      ? "border-border/60 opacity-70"
                      : cn("border-border/60 border-l-4 bg-card hover:border-foreground/25 dark:hover:border-white/20", meta.accent),
                )}
              >
                {stage.isCurrent ? (
                  <span className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-500 px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm dark:bg-blue-400 dark:text-blue-950">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75 dark:bg-blue-950" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white dark:bg-blue-950" />
                    </span>
                    Текущий этап
                  </span>
                ) : null}
                <div className="flex items-start justify-between gap-3">
                  <h3 className="flex min-w-0 flex-1 items-baseline gap-2 font-semibold">
                    <span className="shrink-0 text-muted-foreground">
                      {stage.number}.
                    </span>
                    <span className="break-words">{stage.title}</span>
                  </h3>
                  <span
                    className={cn(
                      "mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                      meta.className,
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {meta.label}
                  </span>
                </div>

                <p className="mt-2 line-clamp-4 pb-3 text-sm leading-relaxed text-muted-foreground">
                  {stage.description}
                </p>

                <div className="flex-1" aria-hidden />

                {hasMissing || !isLocked ? (
                  <div className="h-px w-full bg-foreground/10 dark:bg-white/10" aria-hidden />
                ) : null}

                <div
                  className={cn(
                    "flex min-h-[3rem] flex-col justify-end gap-2 pt-3",
                  )}
                >
                  {hasMissing ? (
                    <ul className="space-y-1 text-xs text-amber-700 dark:text-amber-300">
                      {stage.missing.map((reason) => (
                        <li
                          key={reason}
                          className="flex items-start gap-1.5"
                        >
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  ) : !isLocked ? (
                    <p className="text-xs text-muted-foreground/70">
                      Условия выполнены — этап доступен.
                    </p>
                  ) : null}

                  {!isLocked ? (
                    <div className="flex items-center justify-end">
                      {onCtaClick ? (
                        <Button
                          type="button"
                          onClick={
                            isBlocked
                              ? undefined
                              : () => onCtaClick?.(stage)
                          }
                          size="sm"
                          title={
                            isBlocked && stage.missing.length > 0
                              ? `Сначала: ${stage.missing.join('; ')}`
                              : undefined
                          }
                          className={cn(
                            "h-8 shrink-0 gap-1 px-2.5 text-xs",
                            isDone &&
                              "border-zinc-300 bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600",
                            !isDone && isFinish &&
                              "bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)] disabled:opacity-50 disabled:cursor-not-allowed",
                            !isDone && !isFinish && stage.state === "available" &&
                              "bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)]",
                            !isDone && !isFinish && isBlocked &&
                              "cursor-help bg-zinc-200 text-zinc-500 dark:bg-zinc-700/60 dark:text-zinc-400",
                          )}
                        >
                          {stage.ctaLabel}
                          {!isDone && !isBlocked ? (
                            <ArrowRight className="h-3.5 w-3.5" />
                          ) : null}
                        </Button>
                      ) : (
                        <Button
                          asChild
                          size="sm"
                          title={
                            isBlocked && stage.missing.length > 0
                              ? `Сначала: ${stage.missing.join('; ')}`
                              : undefined
                          }
                          className={cn(
                            "h-8 shrink-0 gap-1 px-2.5 text-xs",
                            isDone &&
                              "border-zinc-300 bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:border-zinc-600 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600",
                            !isDone && isFinish &&
                              "bg-[var(--main-red)] text-white hover:bg-[var(--secondary-red)]",
                            !isDone && !isFinish && stage.state === "available" &&
                              "bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)]",
                            !isDone && !isFinish && isBlocked &&
                              "cursor-help bg-zinc-200 text-zinc-500 hover:bg-zinc-300 dark:bg-zinc-700/60 dark:text-zinc-400 dark:hover:bg-zinc-700",
                          )}
                        >
                          <Link href={stage.href}>
                            {stage.ctaLabel}
                            {!isDone ? (
                              <ArrowRight className="h-3.5 w-3.5" />
                            ) : null}
                          </Link>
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
