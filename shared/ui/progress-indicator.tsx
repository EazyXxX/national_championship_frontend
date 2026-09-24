import Link from "next/link";
import { BarChart3 } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export type ProgressIndicatorProps = {
  /** Сколько завершено. */
  completed: number;
  /** Всего (без авто-проходов). */
  total: number;
  /** Сколько боёв идёт прямо сейчас. */
  live?: number;
  /** Ссылка на страницу статистики — индикатор кликабелен. */
  href?: string;
  className?: string;
};

/**
 * Компактная строка-индикатор прогресса: прогресс-бар + «X/Y · идут N».
 * Используется на рабочих экранах («Этапы», «Бои», «Сетки») вместо
 * громоздких плиточных сводок — подробная статистика живёт на отдельной
 * странице «Статистика».
 */
export function ProgressIndicator({
  completed,
  total,
  live = 0,
  href,
  className,
}: ProgressIndicatorProps) {
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  const body = (
    <>
      <div className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-muted">
        <span
          className="block h-full rounded-full bg-emerald-500 transition-[width]"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
        {completed}/{total} · {percent}%
      </span>
      {live > 0 ? (
        <span className="shrink-0 text-xs font-medium tabular-nums text-sky-700 dark:text-sky-300">
          идут: {live}
        </span>
      ) : null}
      {href ? (
        <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--main-blue)]">
          <BarChart3 className="h-3.5 w-3.5" aria-hidden />
          Статистика
        </span>
      ) : null}
    </>
  );

  const classes = cn(
    "flex items-center gap-2",
    href && "rounded-md px-1 py-1 transition-colors hover:bg-foreground/[0.04]",
    className,
  );

  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        aria-label="Открыть статистику соревнования"
      >
        {body}
      </Link>
    );
  }

  return <div className={classes}>{body}</div>;
}
