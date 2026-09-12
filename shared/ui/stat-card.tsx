import { cn } from "@/shared/lib/utils";

export type StatTone = "default" | "live" | "success" | "muted";

const toneClass: Record<StatTone, string> = {
  default: "text-foreground",
  live: "text-sky-700 dark:text-sky-300",
  success: "text-emerald-700 dark:text-emerald-300",
  muted: "text-muted-foreground",
};

export type StatItem = {
  /** Подпись (что считаем). */
  label: string;
  /** Основное значение. */
  value: number | string;
  /** Знаменатель для формата «value / of» (например, «12 / 20»). */
  of?: number | string;
  /** Смысловой цвет значения. */
  tone?: StatTone;
};

/**
 * Компактная карточка одной метрики. Переиспользуется на разных экранах
 * (бои, сетки, этапы, публичное событие), чтобы статистика выглядела единообразно.
 */
export function StatCard({
  label,
  value,
  of,
  tone = "default",
  className,
}: StatItem & { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-md border-border/60 bg-muted/40 px-2.5 py-1.5",
        className,
      )}
    >
      <p className="text-[11px] leading-none text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-lg font-semibold leading-none tabular-nums",
          toneClass[tone],
        )}
      >
        {value}
        {of !== undefined ? (
          <span className="text-xs font-normal text-muted-foreground">
            {" / "}
            {of}
          </span>
        ) : null}
      </p>
    </div>
  );
}

/**
 * Сетка метрик. По умолчанию 2 колонки на узких экранах и 5 — на широких.
 */
export function StatGrid({
  items,
  className,
}: {
  items: StatItem[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5",
        className,
      )}
    >
      {items.map((item) => (
        <StatCard key={item.label} {...item} />
      ))}
    </div>
  );
}
