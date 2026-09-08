'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Trophy } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { getFightStatusLabel } from '../lib/fightStatus';
import type { BracketFight, BracketDto, BracketParticipant } from '../model/types';

interface BracketVisualizationProps {
  bracket: Pick<BracketDto, 'id' | 'bracketSize' | 'fights'>;
  onFightClick?: (fightId: string) => void;
  /** Compact mode: single-line rows, flat CSS connectors. */
  compact?: boolean;
  /** Highlight fights matching athlete search (case-insensitive). */
  highlightQuery?: string;
  /** Highlight fights on this mat; dim the rest when set. */
  highlightMatId?: string | null;
}

const ROUND_LABELS_FROM_FINAL = ['Финал', '1/2', '1/4', '1/8', '1/16'] as const;

function roundLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  return ROUND_LABELS_FROM_FINAL[fromEnd] ?? `Раунд ${round}`;
}

function roundHeaderClass(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) {
    return 'text-amber-800 dark:text-amber-200';
  }
  if (fromEnd === 1) {
    return 'text-sky-800 dark:text-sky-200';
  }
  return 'text-muted-foreground';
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
        'flex h-8 items-center justify-between gap-2 rounded px-2.5 text-[13px] leading-none',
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
            'shrink-0 tabular-nums text-xs',
            isWinner
              ? 'text-amber-700 dark:text-amber-200'
              : 'text-muted-foreground',
          )}
        >
          {score}
        </span>
      ) : null}
    </div>
  );
}

const SLOT = 124;
const HEADER_H = 40;
const CONNECTOR_W = 32;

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
        'w-full rounded-md border border-border bg-muted/50 px-1.5 py-1.5 transition-all dark:bg-muted/40',
        (fight.isFinal || isFinalRound) &&
          !matched &&
          'border-amber-500/55 dark:border-amber-400/45',
        clickable &&
          'cursor-pointer hover:border-zinc-400 hover:bg-zinc-200/90 hover:ring-1 hover:ring-zinc-400/45 dark:hover:border-zinc-400 dark:hover:bg-zinc-700/80 dark:hover:ring-zinc-400/40',
        // Filter dim — restore on hover so the target stays readable.
        dimmed && 'opacity-55 hover:opacity-100',
        // Filter match: outline only — fill is reserved for hover.
        matched &&
          'border-zinc-400 ring-1 ring-zinc-400/50 dark:border-zinc-400 dark:ring-zinc-400/45',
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
      <div className="mt-1.5 flex items-center gap-1.5 border-t border-border px-1 pt-1.5 text-[11px] leading-none">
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
            <span className="truncate font-medium text-zinc-800 dark:text-zinc-100">
              {fight.mat.name}
            </span>
          </>
        ) : null}
        {time ? (
          <>
            <MetaSep />
            <span className="shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400">
              {time}
            </span>
          </>
        ) : null}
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
  const rootRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    if (!query || !rootRef.current) return;
    const el = rootRef.current.querySelector<HTMLElement>(
      '[data-fight-match="true"]',
    );
    el?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [query, bracket.id]);

  const scoreOf = (fight: BracketFight, side: 1 | 2): number | null => {
    const raw = side === 1 ? fight.participant1Score : fight.participant2Score;
    return typeof raw === 'number' ? raw : null;
  };

  return (
    <div ref={rootRef} className="w-full pb-3">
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
                      'sticky top-0 z-10 mb-2 flex items-center justify-center gap-1.5 rounded-md bg-muted/90 px-2 text-center text-xs font-semibold uppercase tracking-wide',
                      roundHeaderClass(round, totalRounds),
                    )}
                    style={{ height: HEADER_H - 8, marginBottom: 8 }}
                  >
                    {isFinal ? (
                      <Trophy
                        className="h-3.5 w-3.5 text-amber-500/80"
                        aria-hidden
                      />
                    ) : null}
                    {roundLabel(round, totalRounds)}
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
                          className="box-border flex items-center px-1 py-2.5"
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
  compact = true,
  highlightQuery,
  highlightMatId,
}: BracketVisualizationProps) {
  if (compact) {
    return (
      <CompactBracket
        bracket={bracket}
        onFightClick={onFightClick}
        highlightQuery={highlightQuery}
        highlightMatId={highlightMatId}
      />
    );
  }
  return <LegacyBracket bracket={bracket} onFightClick={onFightClick} />;
}

function LegacyBracket({
  bracket,
  onFightClick,
}: Omit<BracketVisualizationProps, 'compact'>) {
  const { fights, bracketSize } = bracket;
  const totalRounds = Math.log2(bracketSize);

  const fightsByRound = new Map<number, BracketFight[]>();
  for (const fight of fights) {
    if (!fightsByRound.has(fight.round)) {
      fightsByRound.set(fight.round, []);
    }
    fightsByRound.get(fight.round)!.push(fight);
  }

  for (const [, roundFights] of fightsByRound.entries()) {
    roundFights.sort((a, b) => a.position - b.position);
  }

  const getParticipantName = (
    participant: BracketParticipant | null,
  ): string => {
    if (!participant) return '—';
    const parts = [participant.lastName, participant.firstName];
    if (participant.middleName) parts.push(participant.middleName);
    return parts.join(' ');
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200';
      case 'IN_PROGRESS':
        return 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200';
      case 'PAUSED':
        return 'bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200';
      case 'SCHEDULED':
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
      case 'CANCELLED':
        return 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200';
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
    }
  };

  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        <div
          className="flex gap-4"
          style={{ minWidth: `${totalRounds * 300}px` }}
        >
          {Array.from({ length: totalRounds }, (_, i) => i + 1).map((_round) => {
            const roundFights = fightsByRound.get(_round) || [];
            const isFinal = _round === totalRounds;

            return (
              <div key={_round} className="min-w-[280px] flex-1">
                <div className="mb-4 text-center">
                  <h3 className="flex items-center justify-center gap-1.5 text-lg font-semibold">
                    {isFinal ? (
                      <Trophy className="h-4 w-4 text-amber-500" aria-hidden />
                    ) : null}
                    {isFinal ? 'Финал' : `Раунд ${_round}`}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {roundFights.length}{' '}
                    {roundFights.length === 1 ? 'бой' : 'боев'}
                  </p>
                </div>
                <div className="space-y-2">
                  {roundFights.map((fight) => {
                    const hasBothParticipants =
                      !!fight.participant1 && !!fight.participant2;
                    const clickable = !!onFightClick && hasBothParticipants;
                    return (
                      <div
                        key={fight.id}
                        className={`rounded-lg border p-3 ${
                          fight.isFinal
                            ? 'border-amber-500/30 bg-white dark:bg-gray-700'
                            : 'border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-700'
                        } ${
                          clickable
                            ? 'cursor-pointer transition duration-150 hover:-translate-y-[1px] hover:bg-gray-50 hover:shadow-md dark:hover:bg-gray-600'
                            : ''
                        }`}
                        onClick={
                          clickable
                            ? () => onFightClick?.(fight.id)
                            : undefined
                        }
                      >
                        <div className="space-y-2">
                          <div
                            className={`rounded p-2 ${
                              fight.winner?.id === fight.participant1?.id
                                ? 'bg-green-100 font-semibold dark:bg-green-900/30'
                                : fight.participant1
                                  ? 'bg-gray-50 dark:bg-gray-800'
                                  : 'bg-gray-100 dark:bg-gray-800'
                            }`}
                          >
                            {fight.isBye && !fight.participant1 ? (
                              <span className="italic text-gray-500">
                                Автоматический проход
                              </span>
                            ) : (
                              <div className="font-medium">
                                {getParticipantName(fight.participant1)}
                              </div>
                            )}
                          </div>

                          <div className="text-center text-xs text-gray-500 dark:text-gray-400">
                            VS
                          </div>

                          <div
                            className={`rounded p-2 ${
                              fight.winner?.id === fight.participant2?.id
                                ? 'bg-green-100 font-semibold dark:bg-green-900/30'
                                : fight.participant2
                                  ? 'bg-gray-50 dark:bg-gray-800'
                                  : 'bg-gray-100 dark:bg-gray-800'
                            }`}
                          >
                            {fight.isBye && !fight.participant2 ? (
                              <span className="italic text-gray-500">
                                Автоматический проход
                              </span>
                            ) : (
                              <div className="font-medium">
                                {getParticipantName(fight.participant2)}
                              </div>
                            )}
                          </div>

                          <div className="space-y-1 border-t border-gray-200 pt-2 dark:border-gray-600">
                            <div className="flex items-center justify-between text-xs">
                              <span
                                className={`rounded px-2 py-1 ${getStatusColor(fight.status)}`}
                              >
                                {getFightStatusLabel(fight.status)}
                              </span>
                              {fight.mat ? (
                                <span className="text-gray-600 dark:text-gray-400">
                                  {fight.mat.name}
                                </span>
                              ) : null}
                            </div>
                            {fight.scheduledTime ? (
                              <div className="text-xs text-gray-600 dark:text-gray-400">
                                {new Date(
                                  fight.scheduledTime,
                                ).toLocaleTimeString('ru-RU', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
