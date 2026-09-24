import React, { useMemo } from "react";
import { Trophy } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { pluralRu } from "@/shared/lib/plural";
import { getFightStatusLabel } from "../lib/fightStatus";
import type {
  BracketFight,
  BracketDto,
  BracketParticipant,
} from "../model/types";

interface MobileBracketProps {
  bracket: Pick<BracketDto, "id" | "bracketSize" | "fights">;
  onFightClick?: (fightId: string) => void;
}

const ROUND_LABELS_FROM_FINAL = ["Финал", "1/2", "1/4", "1/8", "1/16"] as const;

function roundLabel(round: number, totalRounds: number): string {
  return ROUND_LABELS_FROM_FINAL[totalRounds - round] ?? `Раунд ${round}`;
}

function shortName(p: BracketParticipant | null): string {
  if (!p) return "";
  return [p.lastName, p.firstName].filter(Boolean).join(" ");
}

function statusDotClass(status: string): string {
  switch (status) {
    case "COMPLETED":
      return "bg-emerald-600 dark:bg-emerald-400";
    case "IN_PROGRESS":
      return "bg-sky-600 dark:bg-sky-400 animate-pulse";
    case "PAUSED":
      return "bg-amber-600 dark:bg-amber-400";
    case "CANCELLED":
      return "bg-red-600 dark:bg-red-400";
    default:
      return "bg-zinc-400 dark:bg-zinc-500";
  }
}

function ParticipantLine({
  name,
  score,
  isWinner,
}: {
  name: string;
  score: number | null;
  isWinner: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-h-8 items-center justify-between gap-2 px-1 py-1 text-[13px] leading-tight",
        isWinner
          ? "font-semibold text-amber-700 dark:text-amber-300"
          : "text-foreground",
      )}
    >
      {/* Пустой слот — видимый прочерк: «место для двоих». */}
      <span
        className={cn(
          "min-w-0 break-words",
          name.trim().length === 0 && "text-muted-foreground/60",
        )}
      >
        {name.trim().length > 0 ? name : "—"}
      </span>
      {name.trim().length > 0 ? (
        <ScoreBadge score={score} isWinner={isWinner} />
      ) : (
        <span className="w-6 shrink-0" aria-hidden />
      )}
    </div>
  );
}

/** Счёт — простой текст без «квадрата»; спейсер держит колонку ровной. */
function ScoreBadge({
  score,
  isWinner,
}: {
  score: number | null;
  isWinner: boolean;
}) {
  if (score === null) {
    return <span className="w-6 shrink-0" aria-hidden />;
  }
  return (
    <span
      className={cn(
        "shrink-0 text-[13px] font-semibold tabular-nums",
        isWinner
          ? "text-amber-700 dark:text-amber-300"
          : "text-muted-foreground",
      )}
    >
      {score}
    </span>
  );
}

function MobileFightCard({
  fight,
  clickable,
  onOpen,
  scoreOf,
}: {
  fight: BracketFight;
  clickable: boolean;
  onOpen?: () => void;
  scoreOf: (fight: BracketFight, side: 1 | 2) => number | null;
}) {
  // Ковёр и время — только когда известны оба участника: до того
  // расписание предварительное и только сбивает с толку.
  const pairKnown = Boolean(fight.participant1 && fight.participant2);
  const time =
    fight.scheduledTime && pairKnown
      ? new Date(fight.scheduledTime).toLocaleTimeString("ru-RU", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : null;

  return (
    <div
      data-fight-id={fight.id}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-label={
        clickable
          ? `Бой: ${shortName(fight.participant1)} против ${shortName(fight.participant2)}`
          : undefined
      }
      onClick={clickable ? onOpen : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen?.();
              }
            }
          : undefined
      }
      className={cn(
        "px-2.5 py-2",
        clickable &&
          "cursor-pointer active:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {(() => {
        // «Автоматический проход» только когда BYE фактически определён:
        // в матче есть конкретный участник. Иначе — обычный запланированный.
        const hasDeterminedBye =
          fight.isBye && Boolean(fight.participant1 || fight.participant2);
        if (hasDeterminedBye) {
          return (
            <>
              {/* У автопрохода нет счёта — он не играл. */}
              <ParticipantLine
                name={shortName(fight.participant1)}
                score={null}
                isWinner={false}
              />
              <div
                className="flex min-h-6 items-center px-1 text-[13px] leading-none text-muted-foreground"
                aria-label="Автоматический проход"
              >
                —
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 border-t border-border/50 px-1 pt-1.5 text-[11px] leading-none text-muted-foreground">
                <span className="truncate">Автоматический проход</span>
              </div>
            </>
          );
        }
        return (
          <>
            <ParticipantLine
              name={shortName(fight.participant1)}
              score={scoreOf(fight, 1)}
              isWinner={Boolean(
                fight.winner && fight.winner.id === fight.participant1?.id,
              )}
            />
            <ParticipantLine
              name={shortName(fight.participant2)}
              score={scoreOf(fight, 2)}
              isWinner={Boolean(
                fight.winner && fight.winner.id === fight.participant2?.id,
              )}
            />
            <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-border/50 pt-1.5 text-[11px] leading-none text-muted-foreground">
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className={cn(
                    "h-1.5 w-1.5 shrink-0 rounded-full",
                    statusDotClass(fight.status),
                  )}
                  aria-hidden
                />
                <span className="truncate">
                  {getFightStatusLabel(fight.status)}
                </span>
              </span>
              {fight.mat && pairKnown ? (
                <span className="flex shrink-0 items-center gap-2">
                  <span className="truncate font-medium text-foreground/80">
                    {fight.mat.name}
                  </span>
                  {time ? <span className="tabular-nums">{time}</span> : null}
                </span>
              ) : time ? (
                <span className="tabular-nums">{time}</span>
              ) : null}
            </div>
          </>
        );
      })()}
    </div>
  );
}

export function MobileBracket({ bracket, onFightClick }: MobileBracketProps) {
  const { fights, bracketSize } = bracket;
  const maxRound = fights.reduce((acc, f) => Math.max(acc, f.round), 0);
  const totalRounds = Math.max(maxRound, Math.ceil(Math.log2(bracketSize)));

  const fightsByRound = useMemo(() => {
    const map = new Map<number, BracketFight[]>();
    for (const fight of fights) {
      const roundFights = map.get(fight.round) ?? [];
      roundFights.push(fight);
      map.set(fight.round, roundFights);
    }
    for (const roundFights of map.values()) {
      roundFights.sort((a, b) => a.position - b.position);
    }
    return map;
  }, [fights]);

  const scoreOf = (fight: BracketFight, side: 1 | 2): number | null => {
    const raw = side === 1 ? fight.participant1Score : fight.participant2Score;
    return typeof raw === "number" ? raw : null;
  };

  return (
    <div className="h-full w-full overflow-y-auto">
      <div className="mx-auto w-full max-w-md space-y-4 py-2">
        {Array.from({ length: totalRounds }, (_, i) => i + 1).map((round) => {
          const roundFights = fightsByRound.get(round) ?? [];
          // Считаем только реальные бои: автопроходы (bye) — не бои.
          const realCount = roundFights.filter((fight) => !fight.isBye).length;

          return (
            <section key={round}>
              <div className="mb-1.5 flex items-center gap-2 px-1">
                {round === totalRounds ? (
                  <Trophy
                    className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden
                  />
                ) : null}
                <h3
                  className={cn(
                    "shrink-0 text-[11px] font-semibold uppercase tracking-wider",
                    round === totalRounds
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-muted-foreground",
                  )}
                >
                  {roundLabel(round, totalRounds)}
                </h3>
                <span className="h-px min-w-2 flex-1 bg-border" aria-hidden />
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground/70">
                  {realCount} {pluralRu(realCount, "бой", "боя", "боёв")}
                </span>
              </div>

              {roundFights.length > 0 ? (
                <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70 bg-background">
                  {roundFights.map((fight) => (
                    <MobileFightCard
                      key={fight.id}
                      fight={fight}
                      clickable={
                        !!onFightClick &&
                        !!fight.participant1 &&
                        !!fight.participant2
                      }
                      onOpen={() => onFightClick?.(fight.id)}
                      scoreOf={scoreOf}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-border px-3 py-3 text-center text-xs text-muted-foreground">
                  В этом раунде пока нет боёв
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
