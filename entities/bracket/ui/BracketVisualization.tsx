'use client';

import React from 'react';
import type { BracketFight, BracketDto, BracketParticipant } from "../model/types";

interface BracketVisualizationProps {
  bracket: Pick<BracketDto, 'id' | 'bracketSize' | 'fights'>;
  onFightClick?: (fightId: string) => void;
  /** Compact mode: single-line rows, flat CSS connectors. */
  compact?: boolean;
}

const ROUND_LABELS = ['1/8', '1/4', '1/2', 'Финал'];

function roundLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  return ROUND_LABELS[fromEnd] ?? `Раунд ${round}`;
}

/** One ~32px participant row. */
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
      className={`flex h-8 items-center justify-between gap-2 rounded px-2.5 text-[13px] leading-none ${
        isBye
          ? 'italic text-muted-foreground'
          : isWinner
            ? 'bg-emerald-500/15 font-semibold text-emerald-800 dark:text-emerald-200'
            : 'text-foreground'
      }`}
    >
      <span className="truncate">{name}</span>
      {typeof score === 'number' ? (
        <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
          {score}
        </span>
      ) : null}
    </div>
  );
}

/** Compact single-line fight card with flat connectors. */
export function CompactBracket({
  bracket,
  onFightClick,
}: {
  bracket: Pick<BracketDto, 'id' | 'bracketSize' | 'fights'>;
  onFightClick?: (fightId: string) => void;
}) {
  const { fights, bracketSize } = bracket;
  const totalRounds = Math.max(1, Math.round(Math.log2(bracketSize)));

  const fightsByRound = new Map<number, BracketFight[]>();
  for (const fight of fights) {
    const roundFights = fightsByRound.get(fight.round) ?? [];
    roundFights.push(fight);
    fightsByRound.set(fight.round, roundFights);
  }
  for (const roundFights of fightsByRound.values()) {
    roundFights.sort((a, b) => a.position - b.position);
  }

  const nameOf = (p: BracketParticipant | null): string => {
    if (!p) return '—';
    return [p.lastName, p.firstName].filter(Boolean).join(' ');
  };

  const scoreOf = (fight: BracketFight, side: 1 | 2): number | null => {
    const raw =
      side === 1 ? fight.participant1Score : fight.participant2Score;
    return typeof raw === 'number' ? raw : null;
  };

  const statusDot = (status: string): string => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-emerald-500';
      case 'IN_PROGRESS':
        return 'bg-blue-500 animate-pulse';
      case 'PAUSED':
        return 'bg-yellow-500';
      case 'CANCELLED':
        return 'bg-red-500';
      default:
        return 'bg-zinc-400';
    }
  };

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex w-full min-w-[min(100%,36rem)] items-stretch">
        {Array.from({ length: totalRounds }, (_, i) => i + 1).map((round, idx) => {
          const roundFights = fightsByRound.get(round) ?? [];
          const isFinal = round === totalRounds;

          return (
            <div key={round} className="flex min-w-0 flex-1 items-stretch">
              {idx > 0 ? (
                <div className="relative w-4 shrink-0 self-stretch sm:w-6" aria-hidden>
                  <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-border" />
                </div>
              ) : null}

              <div className="min-w-[9.5rem] flex-1 sm:min-w-[11rem]">
                <div className="mb-2 text-center text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {isFinal ? 'Финал' : roundLabel(round, totalRounds)}
                </div>
                <div
                  className="flex flex-col justify-around gap-1"
                  style={{ minHeight: `${Math.max(roundFights.length, 1) * 80}px` }}
                >
                  {roundFights.map((fight) => {
                    const isBye =
                      fight.isBye &&
                      (!fight.participant1 || !fight.participant2);
                    const clickable =
                      !!onFightClick && !!fight.participant1 && !!fight.participant2;
                    return (
                      <div
                        key={fight.id}
                        role={clickable ? 'button' : undefined}
                        tabIndex={clickable ? 0 : undefined}
                        onClick={clickable ? () => onFightClick?.(fight.id) : undefined}
                        onKeyDown={
                          clickable
                            ? (e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  onFightClick?.(fight.id);
                                }
                              }
                            : undefined
                        }
                        className={`rounded-md border px-1.5 py-1 transition-colors ${
                          fight.isFinal
                            ? 'border-amber-400/70 bg-amber-500/5'
                            : 'border-border/70 bg-card'
                        } ${
                          isBye ? 'opacity-60' : ''
                        } ${
                          clickable
                            ? 'cursor-pointer hover:border-foreground/30 dark:hover:border-white/25'
                            : ''
                        }`}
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
                        <div className="mt-1 flex items-center gap-1.5 px-0.5 text-[11px] text-muted-foreground">
                          <span className={`h-1.5 w-1.5 rounded-full ${statusDot(fight.status)}`} />
                          {fight.mat ? <span>{fight.mat.name}</span> : null}
                          {fight.scheduledTime ? (
                            <span>
                              {new Date(fight.scheduledTime).toLocaleTimeString('ru-RU', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BracketVisualization({
  bracket,
  onFightClick,
  compact = true,
}: BracketVisualizationProps) {
  if (compact) {
    return <CompactBracket bracket={bracket} onFightClick={onFightClick} />;
  }
  return <LegacyBracket bracket={bracket} onFightClick={onFightClick} />;
}

function LegacyBracket({ bracket, onFightClick }: Omit<BracketVisualizationProps, 'compact'>) {
  const { fights, bracketSize } = bracket;
  const totalRounds = Math.log2(bracketSize);

  // Группируем бои по раундам
  const fightsByRound = new Map<number, BracketFight[]>();
  for (const fight of fights) {
    if (!fightsByRound.has(fight.round)) {
      fightsByRound.set(fight.round, []);
    }
    fightsByRound.get(fight.round)!.push(fight);
  }

  // Сортируем бои в каждом раунде по позиции
  for (const [, roundFights] of fightsByRound.entries()) {
    roundFights.sort((a, b) => a.position - b.position);
  }

  const getParticipantName = (participant: BracketParticipant | null): string => {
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
      case 'SCHEDULED':
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
      case 'CANCELLED':
        return 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200';
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200';
    }
  };

  const getStatusText = (status: string): string => {
    switch (status) {
      case 'COMPLETED':
        return 'Завершён';
      case 'IN_PROGRESS':
        return 'Идёт';
      case 'PAUSED':
        return 'Пауза';
      case 'SCHEDULED':
        return 'Запланирован';
      case 'CANCELLED':
        return 'Отменён';
      default:
        return status;
    }
  };

  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        <div className="flex gap-4" style={{ minWidth: `${totalRounds * 300}px` }}>
          {Array.from({ length: totalRounds }, (_, i) => i + 1).map((_round) => {
            const roundFights = fightsByRound.get(_round) || [];
            const isFinal = _round === totalRounds;

            return (
              <div key={_round} className="flex-1 min-w-[280px]">
                <div className="text-center mb-4">
                  <h3 className="font-semibold text-lg">
                    {isFinal ? 'Финал' : `Раунд ${_round}`}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {roundFights.length} {roundFights.length === 1 ? 'бой' : 'боев'}
                  </p>
                </div>
                <div className="space-y-2">
                  {roundFights.map((fight) => {
                    const hasBothParticipants = !!fight.participant1 && !!fight.participant2;
                    const clickable = !!onFightClick && hasBothParticipants;
                    return (
                      <div
                        key={fight.id}
                        className={`border rounded-lg p-3 ${fight.isFinal
                            ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20'
                            : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700'
                          } ${clickable
                            ? 'cursor-pointer hover:shadow-md hover:-translate-y-[1px] hover:bg-gray-50 dark:hover:bg-gray-600 transition duration-150'
                            : ''
                          }`}
                        onClick={clickable ? () => onFightClick?.(fight.id) : undefined}
                      >
                        <div className="space-y-2">
                          {/* Участник 1 */}
                          <div
                            className={`p-2 rounded ${fight.winner?.id === fight.participant1?.id
                                ? 'bg-green-100 dark:bg-green-900/30 font-semibold'
                                : fight.participant1
                                  ? 'bg-gray-50 dark:bg-gray-800'
                                  : 'bg-gray-100 dark:bg-gray-800'
                              }`}
                          >
                            {fight.isBye && !fight.participant1 ? (
                              <span className="text-gray-500 italic">Автоматический проход</span>
                            ) : (
                              <div>
                                <div className="font-medium">
                                  {getParticipantName(fight.participant1)}
                                </div>
                                {fight.participant1 && (
                                  <div className="text-xs text-gray-600 dark:text-gray-400">
                                    Участник 1
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* VS */}
                          <div className="text-center text-xs text-gray-500 dark:text-gray-400">
                            VS
                          </div>

                          {/* Участник 2 */}
                          <div
                            className={`p-2 rounded ${fight.winner?.id === fight.participant2?.id
                                ? 'bg-green-100 dark:bg-green-900/30 font-semibold'
                                : fight.participant2
                                  ? 'bg-gray-50 dark:bg-gray-800'
                                  : 'bg-gray-100 dark:bg-gray-800'
                              }`}
                          >
                            {fight.isBye && !fight.participant2 ? (
                              <span className="text-gray-500 italic">Автоматический проход</span>
                            ) : (
                              <div>
                                <div className="font-medium">
                                  {getParticipantName(fight.participant2)}
                                </div>
                                {fight.participant2 && (
                                  <div className="text-xs text-gray-600 dark:text-gray-400">
                                    Участник 2
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Информация о бое */}
                          <div className="pt-2 border-t border-gray-200 dark:border-gray-600 space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className={`px-2 py-1 rounded ${getStatusColor(fight.status)}`}>
                                {getStatusText(fight.status)}
                              </span>
                              {fight.mat && (
                                <span className="text-gray-600 dark:text-gray-400">
                                  {fight.mat.name}
                                </span>
                              )}
                            </div>
                            {fight.scheduledTime && (
                              <div className="text-xs text-gray-600 dark:text-gray-400">
                                {new Date(fight.scheduledTime).toLocaleTimeString('ru-RU', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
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

