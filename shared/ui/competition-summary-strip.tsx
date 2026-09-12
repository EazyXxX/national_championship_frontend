import Link from "next/link";
import { BarChart3 } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { ProgressIndicator } from "./progress-indicator";

export type SummaryStripTone = "default" | "live" | "success";

const toneClass: Record<SummaryStripTone, string> = {
  default: "text-foreground",
  live: "text-sky-700 dark:text-sky-300",
  success: "text-emerald-700 dark:text-emerald-300",
};

export type SummaryStripItem = {
  label: string;
  value: number | string;
  tone?: SummaryStripTone;
};

/**
 * Единая строка-сводка для рабочих экранов («Этапы», «Бои», «Сетки»):
 * пара контекстных цифр + прогресс-бар + подпись «Статистика».
 * Когда есть href — вся полоска превращается в одну ссылку на страницу
 * статистики (кликабельная область больше, чем у одного индикатора).
 */
export function CompetitionSummaryStrip({
  completed,
  total,
  live = 0,
  href,
  items = [],
  className,
}: {
  /** Сколько завершено (без авто-проходов). */
  completed: number;
  /** Всего боёв (без авто-проходов). */
  total: number;
  /** Сколько боёв идёт прямо сейчас. */
  live?: number;
  /** Ссылка на страницу статистики. */
  href?: string;
  /** Дополнительные контекстные цифры (например, «Ковров: 3»). */
  items?: SummaryStripItem[];
  className?: string;
}) {
  const body = (
    <>
      {items.map((item) => (
        <span key={item.label} className="text-muted-foreground">
          {item.label}:{" "}
          <span
            className={cn(
              "font-semibold",
              toneClass[item.tone ?? "default"],
            )}
          >
            {item.value}
          </span>
        </span>
      ))}
      <span className="min-w-[11rem] flex-1">
        <ProgressIndicator completed={completed} total={total} live={live} />
      </span>
      {href ? (
        <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--main-blue)]">
          <BarChart3 className="h-3.5 w-3.5" aria-hidden />
          Статистика
        </span>
      ) : null}
    </>
  );

  const box = cn(
    "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-card px-3 py-2.5 text-sm shadow-sm",
    href && "transition-colors hover:bg-foreground/[0.04]",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={box} aria-label="Открыть статистику соревнования">
        {body}
      </Link>
    );
  }

  return <div className={box}>{body}</div>;
}
