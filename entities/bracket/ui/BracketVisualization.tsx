'use client';

import React from 'react';

interface Participant {
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
}

interface Fight {
  id: string;
  round: number;
  position: number;
  isFinal: boolean;
  participant1: Participant | null;
  participant2: Participant | null;
  winner: Participant | null;
  isBye: boolean;
  scheduledTime: string | null;
  status: string;
  mat: {
    id: string;
    name: string;
    number: number;
  } | null;
}

interface Bracket {
  id: string;
  bracketSize: number;
  fights: Fight[];
}

interface BracketVisualizationProps {
  bracket: Bracket;
  onFightClick?: (fightId: string) => void;
}

export function BracketVisualization({ bracket, onFightClick }: BracketVisualizationProps) {
  const { fights, bracketSize } = bracket;
  const totalRounds = Math.log2(bracketSize);

  // Группируем бои по раундам
  const fightsByRound = new Map<number, Fight[]>();
  for (const fight of fights) {
    if (!fightsByRound.has(fight.round)) {
      fightsByRound.set(fight.round, []);
    }
    fightsByRound.get(fight.round)!.push(fight);
  }

  // Сортируем бои в каждом раунде по позиции
  for (const [round, roundFights] of fightsByRound.entries()) {
    roundFights.sort((a, b) => a.position - b.position);
  }

  const getParticipantName = (participant: Participant | null): string => {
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
        return 'Завершен';
      case 'IN_PROGRESS':
        return 'В процессе';
      case 'SCHEDULED':
        return 'Запланирован';
      case 'CANCELLED':
        return 'Отменен';
      default:
        return status;
    }
  };

  return (
    <div className="overflow-x-auto">
      <div className="inline-block min-w-full">
        <div className="flex gap-4" style={{ minWidth: `${totalRounds * 300}px` }}>
          {Array.from({ length: totalRounds }, (_, i) => i + 1).map((round) => {
            const roundFights = fightsByRound.get(round) || [];
            const isFinal = round === totalRounds;

            return (
              <div key={round} className="flex-1 min-w-[280px]">
                <div className="text-center mb-4">
                  <h3 className="font-semibold text-lg">
                    {isFinal ? 'Финал' : `Раунд ${round}`}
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






