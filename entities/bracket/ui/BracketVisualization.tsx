'use client';

import React, { useMemo } from 'react';
import { Trophy } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { getFightStatusLabel } from '../lib/fightStatus';
import { MobileBracket } from './MobileBracket';
import type { BracketFight, BracketDto, BracketParticipant } from '../model/types';

interface BracketVisualizationProps {
  bracket: Pick<BracketDto, 'id' | 'bracketSize' | 'fights'>;
  onFightClick?: (fightId: string) => void;
  /** Highlight fights matching athlete search (case-insensitive). */
  highlightQuery?: string;
  /** Highlight fights on this mat; dim the rest when set. */
  highlightMatId?: string | null;
  /** Mobile mode: vertical list of rounds optimized for mobile devices */
  mobile?: boolean;
  /** Vertical tree layout (rounds top-to-bottom) for portrait screens. */
  vertical?: boolean;
}

const ROUND_LABELS_FROM_FINAL = ['Финал', '1/2', '1/4', '1/8', '1/16'] as const;

function roundLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  return ROUND_LABELS_FROM_FINAL[fromEnd] ?? `Раунд ${round}`;
}

function nameOf(p: BracketParticipant | null): string {
  if (!p) return '—';
  return [p.lastName, p.firstName].filter(Boolean).join(' ');
}

function fightMatchesQuery(fight: BracketFight, query: string): boolean {
  if (!query) return false;
  const q = query.trim().toLowerCase();
  if (!q) return false;
  const hay = [fight.participant1, fight.participant2, fight.winner]
    .filter(Boolean)
    .map((p) =>
      [p!.lastName, p!.firstName, p!.middleName, p!.organization]
        .filter(Boolean)
        .join(' ')
        .toLowerCase(),
    )
    .join(' ');
  return hay.includes(q);
}

function statusDot(status: string): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-600 dark:bg-emerald-400';
    case 'IN_PROGRESS':
      return 'bg-sky-600 dark:bg-sky-400 animate-pulse';
    case 'PAUSED':
      return 'bg-amber-600 dark:bg-amber-400';
    case 'CANCELLED':
      return 'bg-red-600 dark:bg-red-400';
    default:
      return 'bg-zinc-400 dark:bg-zinc-500';
  }
}

/** Winner: gold weight — readable in light and dark. */
function ParticipantRow({
  name,
  score,
  isWinner,
  isBye,
}: {
  name: string;
  score?: number | null;
  isWinner: boolean;
  isBye?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex h-7 items-center justify-between gap-2 rounded px-2 text-[12.5px] leading-none',
        isBye
          ? 'italic text-muted-foreground'
          : isWinner
            ? 'bg-amber-500/20 font-semibold text-amber-800 dark:bg-amber-400/20 dark:text-amber-100'
            : 'text-foreground',
      )}
    >
      <span className="truncate">{name}</span>
      {typeof score === 'number' ? (
        <span
          className={cn(
            'shrink-0 text-xs font-semibold tabular-nums',
            isWinner
              ? 'text-amber-800 dark:text-amber-100'
              : 'text-muted-foreground',
          )}
        >
          {score}
        </span>
      ) : (
        <span className="w-6 shrink-0" aria-hidden />
      )}
    </div>
  );
}

const SLOT = 100;
const HEADER_H = 36;
const CONNECTOR_W = 24;

// Вертикальный (портретный) layout: ширина слота между соседними боями
// раунда (шаг удваивается с каждым раундом) и фиксированная ширина карточки.
// Слот достаточно широкий, чтобы карточка показывала все данные
// (статус · ковёр · время). Одинаковая ширина карточек во всех раундах.
const V_SLOT = 200;
const V_CARD_W = 192;

/** Elbow connectors for the vertical layout: rounds stacked top-to-bottom. */
function VerticalElbows({
  prevSlot,
  pairs,
}: {
  prevSlot: number;
  pairs: number;
}) {
  const width = pairs * prevSlot * 2;
  const midY = CONNECTOR_W / 2;

  return (
    <svg
      width={width}
      height={CONNECTOR_W}
      className="shrink-0 text-border"
      aria-hidden
    >
      {Array.from({ length: pairs }, (_, pair) => {
        const x1 = pair * prevSlot * 2 + prevSlot / 2;
        const x2 = pair * prevSlot * 2 + prevSlot + prevSlot / 2;
        const xm = (x1 + x2) / 2;
        return (
          <path
            key={pair}
            d={`M${x1} 0 V${midY} M${x2} 0 V${midY} M${x1} ${midY} H${x2} M${xm} ${midY} V${CONNECTOR_W}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        );
      })}
    </svg>
  );
}

/** Classic single-elim elbow connectors between rounds. */
function BracketElbows({
  prevSlot,
  pairs,
}: {
  prevSlot: number;
  pairs: number;
}) {
  const height = pairs * prevSlot * 2;
  const midX = CONNECTOR_W / 2;

  return (
    <svg
      width={CONNECTOR_W}
      height={height}
      className="shrink-0 text-border"
      aria-hidden
    >
      {Array.from({ length: pairs }, (_, pair) => {
        const y1 = pair * prevSlot * 2 + prevSlot / 2;
        const y2 = pair * prevSlot * 2 + prevSlot + prevSlot / 2;
        const ym = (y1 + y2) / 2;
        return (
          <path
            key={pair}
            d={`M0 ${y1} H${midX} M0 ${y2} H${midX} M${midX} ${y1} V${y2} M${midX} ${ym} H${CONNECTOR_W}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        );
      })}
    </svg>
  );
}

function statusTextClass(status: string): string {
  switch (status) {
    case 'COMPLETED':
      return 'text-zinc-700 dark:text-zinc-300';
    case 'IN_PROGRESS':
      return 'text-sky-700 dark:text-sky-300';
    case 'PAUSED':
      return 'text-amber-700 dark:text-amber-300';
    case 'CANCELLED':
      return 'text-red-700 dark:text-red-300';
    default:
      return 'text-zinc-600 dark:text-zinc-400';
  }
}

function MetaSep() {
  return (
    <span
      className="mx-0.5 h-3 w-px shrink-0 bg-zinc-300 dark:bg-zinc-600"
      aria-hidden
    />
  );
}

function FightCard({
  fight,
  isFinalRound,
  clickable,
  dimmed,
  matched,
  onOpen,
  scoreOf,
}: {
  fight: BracketFight;
  isFinalRound: boolean;
  clickable: boolean;
  dimmed: boolean;
  matched: boolean;
  onOpen?: () => void;
  scoreOf: (fight: BracketFight, side: 1 | 2) => number | null;
}) {
  const time = fight.scheduledTime
    ? new Date(fight.scheduledTime).toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      data-fight-id={fight.id}
      data-fight-match={matched ? 'true' : undefined}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onClick={clickable ? onOpen : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpen?.();
              }
            }
          : undefined
      }
      className={cn(
        'w-full rounded-md border border-border bg-card p-1 transition-colors',
        (fight.isFinal || isFinalRound) &&
          !matched &&
          'border-amber-500/45 dark:border-amber-400/35',
        clickable &&
          'cursor-pointer hover:border-ring hover:bg-muted/60',
        // Filter dim — restore on hover so the target stays readable.
        dimmed && 'opacity-45 hover:opacity-100',
        // Filter match: outline only — fill is reserved for hover.
        matched &&
          'border-amber-500 ring-2 ring-amber-400/60 dark:border-amber-400',
      )}
    >
      <ParticipantRow
        name={nameOf(fight.participant1)}
        score={scoreOf(fight, 1)}
        isWinner={fight.winner?.id === fight.participant1?.id}
        isBye={fight.isBye && !fight.participant1}
      />
      <ParticipantRow
        name={nameOf(fight.participant2)}
        score={scoreOf(fight, 2)}
        isWinner={fight.winner?.id === fight.participant2?.id}
        isBye={fight.isBye && !fight.participant2}
      />
      <div className="mt-1 flex items-center gap-1.5 border-t border-border/60 px-1 pt-1 text-[11px] leading-none">
        <span
          className={cn(
            'inline-flex min-w-0 items-center gap-1.5 font-medium',
            statusTextClass(fight.status),
          )}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 shrink-0 rounded-full',
              statusDot(fight.status),
            )}
            aria-hidden
          />
          <span className="truncate">{getFightStatusLabel(fight.status)}</span>
        </span>
        {fight.mat ? (
          <>
            <MetaSep />
            <span className="truncate font-medium text-foreground/80">
              {fight.mat.name}
            </span>
          </>
        ) : null}
        {time ? (
          <>
            <MetaSep />
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {time}
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Vertical (portrait) single-elim layout: rounds stacked top-to-bottom. */
export function VerticalBracket({
  bracket,
  onFightClick,
  highlightQuery = '',
  highlightMatId = null,
}: {
  bracket: Pick<BracketDto, 'id' | 'bracketSize' | 'fights'>;
  onFightClick?: (fightId: string) => void;
  highlightQuery?: string;
  highlightMatId?: string | null;
}) {
  const { fights, bracketSize } = bracket;
  const totalRounds = Math.max(1, Math.round(Math.log2(bracketSize)));
  const query = highlightQuery.trim();
  const hasDimFilter = Boolean(query || highlightMatId);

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

  const firstRoundCount = Math.max(
    fightsByRound.get(1)?.length ?? 0,
    Math.ceil(bracketSize / 2),
  );
  const treeWidth = firstRoundCount * V_SLOT;

  const scoreOf = (fight: BracketFight, side: 1 | 2): number | null => {
    const raw = side === 1 ? fight.participant1Score : fight.participant2Score;
    return typeof raw === 'number' ? raw : null;
  };

  return (
    <div className="w-full pb-3">
      <div className="flex w-fit min-w-full flex-col items-start gap-1">
        {Array.from({ length: totalRounds }, (_, i) => i + 1).map(
          (round, idx) => {
            const roundFights = fightsByRound.get(round) ?? [];
            const isFinal = round === totalRounds;
            const slot = V_SLOT * Math.pow(2, idx);
            const prevSlot = V_SLOT * Math.pow(2, Math.max(idx - 1, 0));
            const pairs = Math.ceil(
              (fightsByRound.get(round - 1)?.length ?? 0) / 2,
            );

            return (
              <React.Fragment key={round}>
                {idx > 0 ? (
                  <VerticalElbows
                    prevSlot={prevSlot}
                    pairs={Math.max(pairs, 1)}
                  />
                ) : null}

                <div className="px-1 pb-1" style={{ width: treeWidth }}>
                  <div
                    className={cn(
                      'mb-1 flex items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-wide',
                      'text-muted-foreground',
                    )}
                    style={{ height: HEADER_H - 10 }}
                  >
                    {isFinal ? (
                      <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    ) : null}
                    <span className="shrink-0">
                      {roundLabel(round, totalRounds)}
                    </span>
                    <span className="h-px min-w-2 flex-1 bg-border" aria-hidden />
                  </div>

                  <div className="flex">
                    {roundFights.map((fight) => {
                      const clickable =
                        !!onFightClick &&
                        !!fight.participant1 &&
                        !!fight.participant2;
                      const matchesQuery = fightMatchesQuery(fight, query);
                      const matchesMat = highlightMatId
                        ? fight.mat?.id === highlightMatId
                        : false;
                      const isMatch =
                        (query ? matchesQuery : true) &&
                        (highlightMatId ? matchesMat : true);

                      return (
                        <div
                          key={fight.id}
                          className="box-border flex shrink-0 justify-center px-1 py-1"
                          style={{ width: slot }}
                        >
                          {/* Фиксированная ширина карточки во всех раундах:
                              слот растёт (×2 каждый раунд), карточка — нет. */}
                          <div style={{ width: V_CARD_W }}>
                            <FightCard
                              fight={fight}
                              isFinalRound={isFinal}
                              clickable={clickable}
                              dimmed={hasDimFilter && !isMatch}
                              matched={hasDimFilter && isMatch}
                              onOpen={() => onFightClick?.(fight.id)}
                              scoreOf={scoreOf}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </React.Fragment>
            );
          },
        )}
      </div>
    </div>
  );
}

/** Tournament-tree layout with elbow connectors. */
export function CompactBracket({
  bracket,
  onFightClick,
  highlightQuery = '',
  highlightMatId = null,
}: {
  bracket: Pick<BracketDto, 'id' | 'bracketSize' | 'fights'>;
  onFightClick?: (fightId: string) => void;
  highlightQuery?: string;
  highlightMatId?: string | null;
}) {
  const { fights, bracketSize } = bracket;
  const totalRounds = Math.max(1, Math.round(Math.log2(bracketSize)));
  const query = highlightQuery.trim();
  const hasDimFilter = Boolean(query || highlightMatId);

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

  const firstRoundCount = Math.max(
    fightsByRound.get(1)?.length ?? 0,
    Math.ceil(bracketSize / 2),
  );
  const treeHeight = firstRoundCount * SLOT;

  const scoreOf = (fight: BracketFight, side: 1 | 2): number | null => {
    const raw = side === 1 ? fight.participant1Score : fight.participant2Score;
    return typeof raw === 'number' ? raw : null;
  };

  return (
    <div className="w-full pb-3">
      <div className="flex w-full min-w-[min(100%,42rem)] items-start gap-1">
        {Array.from({ length: totalRounds }, (_, i) => i + 1).map(
          (round, idx) => {
            const roundFights = fightsByRound.get(round) ?? [];
            const isFinal = round === totalRounds;
            const slot = SLOT * Math.pow(2, idx);
            const prevSlot = SLOT * Math.pow(2, Math.max(idx - 1, 0));
            const pairs = Math.ceil(
              (fightsByRound.get(round - 1)?.length ?? 0) / 2,
            );

            return (
              <React.Fragment key={round}>
                {idx > 0 ? (
                  <div
                    className="shrink-0"
                    style={{ paddingTop: HEADER_H }}
                    aria-hidden
                  >
                    <BracketElbows
                      prevSlot={prevSlot}
                      pairs={Math.max(pairs, 1)}
                    />
                  </div>
                ) : null}

                <div className="min-w-[10.5rem] flex-1 px-1 pb-1">
                  <div
                    className={cn(
                      'mb-3 flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold uppercase tracking-wide',
                      'bg-muted/60 text-muted-foreground',
                    )}
                    style={{ height: HEADER_H - 8, marginBottom: 12 }}
                  >
                    {isFinal ? (
                      <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    ) : null}
                    <span className="shrink-0">{roundLabel(round, totalRounds)}</span>
                    <span className="h-px min-w-2 flex-1 bg-border" aria-hidden />
                  </div>

                  <div style={{ height: treeHeight }}>
                    {roundFights.map((fight) => {
                      const clickable =
                        !!onFightClick &&
                        !!fight.participant1 &&
                        !!fight.participant2;
                      const matchesQuery = fightMatchesQuery(fight, query);
                      const matchesMat = highlightMatId
                        ? fight.mat?.id === highlightMatId
                        : false;
                      const isMatch =
                        (query ? matchesQuery : true) &&
                        (highlightMatId ? matchesMat : true);

                      return (
                        <div
                          key={fight.id}
                          className="box-border flex items-center px-1 py-2"
                          style={{ height: slot }}
                        >
                          <FightCard
                            fight={fight}
                            isFinalRound={isFinal}
                            clickable={clickable}
                            dimmed={hasDimFilter && !isMatch}
                            matched={hasDimFilter && isMatch}
                            onOpen={() => onFightClick?.(fight.id)}
                            scoreOf={scoreOf}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </React.Fragment>
            );
          },
        )}
      </div>
    </div>
  );
}

export function BracketVisualization({
  bracket,
  onFightClick,
  highlightQuery,
  highlightMatId,
  mobile = false,
  vertical = false,
}: BracketVisualizationProps) {
  if (vertical) {
    return (
      <VerticalBracket
        bracket={bracket}
        onFightClick={onFightClick}
        highlightQuery={highlightQuery}
        highlightMatId={highlightMatId}
      />
    );
  }
  if (mobile) {
    return <MobileBracket bracket={bracket} onFightClick={onFightClick} />;
  }
  return (
    <CompactBracket
      bracket={bracket}
      onFightClick={onFightClick}
      highlightQuery={highlightQuery}
      highlightMatId={highlightMatId}
    />
  );
}
