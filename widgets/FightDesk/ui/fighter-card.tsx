'use client';

import { Button } from '@/shared/ui/button';
import { Trophy } from 'lucide-react';
import {
  type BracketParticipant,
} from '@/entities/bracket';
import {
  isInjuryOutcome,
  isDisqualificationOutcome,
  isJudgePickOutcome,
} from '@/widgets/FightDesk/model/fight-helpers';

export type Side = 'left' | 'right';

export function FighterCard({
  participant,
  side,
  score,
  penalty,
  isWinner,
  opponentSubmission,
  judgeDecisionReason,
  canEditScores,
  updatingScores,
  onAdjustScore,
  onAdjustPenalty,
  onSurrender,
  onInjury,
  onDisqualification,
  opponent,
}: {
  participant: BracketParticipant | null;
  side: Side;
  score: number;
  penalty: number;
  isWinner: boolean;
  opponentSubmission: boolean;
  judgeDecisionReason: string | null;
  canEditScores: boolean;
  updatingScores: boolean;
  onAdjustScore: (delta: number) => void;
  onAdjustPenalty: (delta: number) => void;
  onSurrender: () => void;
  onInjury: () => void;
  onDisqualification: () => void;
  opponent: BracketParticipant | null;
}) {
  const isRed = side === 'left';
  const theme = isRed
    ? {
        bg: 'bg-red-50 dark:bg-red-900/30',
        border: 'border-red-300 dark:border-red-700',
        text: 'text-red-700 dark:text-red-300',
        textScore: 'text-red-900 dark:text-red-100',
        btnBorder: 'border-red-300 text-red-800 hover:bg-red-100 dark:border-red-600 dark:text-red-200 dark:hover:bg-red-900/50',
        scoreBtn: 'border-red-300 text-red-800 hover:bg-red-100 dark:border-red-600 dark:text-red-100 dark:hover:bg-red-900/60',
        actionBtn: 'border-red-400 text-red-800 hover:bg-red-100 dark:border-red-500 dark:text-red-200 dark:hover:bg-red-900/50',
        scoreBg: 'bg-red-100/80 dark:bg-red-900/40',
        outcomeBg: 'bg-red-100 dark:bg-red-900',
        outcomeText: 'text-red-800 dark:text-red-200',
      }
    : {
        bg: 'bg-blue-50 dark:bg-blue-900/30',
        border: 'border-blue-300 dark:border-blue-700',
        text: 'text-blue-700 dark:text-blue-300',
        textScore: 'text-blue-900 dark:text-blue-100',
        btnBorder: 'border-blue-300 text-blue-800 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-200 dark:hover:bg-blue-900/50',
        scoreBtn: 'border-blue-300 text-blue-800 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-100 dark:hover:bg-blue-900/60',
        actionBtn: 'border-blue-400 text-blue-800 hover:bg-blue-100 dark:border-blue-500 dark:text-blue-200 dark:hover:bg-blue-900/50',
        scoreBg: 'bg-blue-100/80 dark:bg-blue-900/40',
        outcomeBg: 'bg-blue-100 dark:bg-blue-900',
        outcomeText: 'text-blue-800 dark:text-blue-200',
      };

  return (
    <div className={`rounded-lg shadow-lg border-2 ${theme.border} ${theme.bg} p-6 flex flex-col justify-between`}>
      {participant ? (
        <>
          <div className="min-w-0">
            <h2 className={`text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2 ${isRed ? '' : 'text-right'}`}>
              {participant.lastName} {participant.firstName}
              {participant.middleName && ` ${participant.middleName}`}
            </h2>
            {participant.organization && (
              <p className={`text-base font-medium ${theme.text} ${isRed ? '' : 'text-right'}`}>
                {participant.organization}
              </p>
            )}
            <div className={`mt-3 flex flex-wrap gap-2 ${isRed ? '' : 'justify-end'}`}>
              {isWinner && (
                <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                  <Trophy className="w-5 h-5" />
                  <span className="text-base font-semibold">Победитель</span>
                  {judgeDecisionReason && isJudgePickOutcome(judgeDecisionReason) && (
                    <span className="text-sm font-medium">· решение судьи</span>
                  )}
                </div>
              )}
              {opponentSubmission && (
                <span className={`px-3 py-1.5 rounded-full text-base font-semibold ${theme.outcomeBg} ${theme.outcomeText}`}>
                  Сдался
                </span>
              )}
              {isInjuryOutcome(judgeDecisionReason) && !isWinner && opponent && (
                <span className={`px-3 py-1.5 rounded-full text-base font-semibold ${theme.outcomeBg} ${theme.outcomeText}`}>
                  Травма
                </span>
              )}
              {isDisqualificationOutcome(judgeDecisionReason) && !isWinner && opponent && (
                <span className={`px-3 py-1.5 rounded-full text-base font-semibold ${theme.outcomeBg} ${theme.outcomeText}`}>
                  Дисквалификация
                </span>
              )}
            </div>
          </div>

          <div className={`mt-4 flex flex-col gap-3 ${isRed ? 'items-start' : 'items-end'} flex-shrink-0`}>
            <div className="flex items-center gap-3">
              <div className={`flex flex-col gap-0.5 rounded-lg border ${theme.btnBorder} px-4 py-3 min-w-[6rem]`}>
                <span className="text-xs uppercase tracking-wide text-center opacity-80">Пен</span>
                <span className="text-3xl font-bold text-center tabular-nums">{penalty}</span>
                <div className="flex gap-0.5 justify-center">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={`h-8 min-w-8 px-2 text-sm ${theme.btnBorder}`}
                    disabled={updatingScores || !canEditScores}
                    onClick={() => onAdjustPenalty(1)}
                  >
                    +1
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={`h-8 min-w-8 px-2 text-sm ${theme.btnBorder}`}
                    disabled={updatingScores || !canEditScores}
                    onClick={() => onAdjustPenalty(-1)}
                  >
                    -1
                  </Button>
                </div>
              </div>
              <div className={`inline-flex items-center gap-3 rounded-xl ${theme.scoreBg} px-6 py-4 min-w-[8rem] justify-center`}>
                <span className={`text-lg font-medium ${theme.text}`}>Очки</span>
                <span className={`text-5xl font-bold tabular-nums ${theme.textScore}`}>
                  {score}
                </span>
              </div>
            </div>

            <div className={`flex flex-wrap gap-2 ${isRed ? '' : 'justify-end'}`}>
              {[1, 2, 3, 4].map((v) => (
                <Button
                  key={`${side}-plus-${v}`}
                  size="sm"
                  variant="outline"
                  className={`h-10 min-w-10 px-3 text-base ${theme.scoreBtn}`}
                  disabled={updatingScores || !canEditScores}
                  onClick={() => onAdjustScore(v)}
                >
                  +{v}
                </Button>
              ))}
              {[1, 2, 3, 4].map((v) => (
                <Button
                  key={`${side}-minus-${v}`}
                  size="sm"
                  variant="outline"
                  className={`h-10 min-w-10 px-3 text-base ${theme.scoreBtn}`}
                  disabled={updatingScores || !canEditScores}
                  onClick={() => onAdjustScore(-v)}
                >
                  -{v}
                </Button>
              ))}
            </div>

            <div className={`flex flex-wrap gap-2 ${isRed ? '' : 'justify-end'}`}>
              <Button
                type="button"
                variant="outline"
                className={`h-10 px-4 text-base ${theme.actionBtn}`}
                disabled={updatingScores || !canEditScores}
                onClick={onSurrender}
              >
                Сдался
              </Button>
              <Button
                type="button"
                variant="outline"
                className={`h-10 px-4 text-base ${theme.actionBtn}`}
                disabled={updatingScores || !canEditScores || !opponent}
                onClick={onInjury}
              >
                Травма
              </Button>
              <Button
                type="button"
                variant="outline"
                className={`h-10 px-4 text-base ${theme.actionBtn}`}
                disabled={updatingScores || !canEditScores || !opponent}
                onClick={onDisqualification}
              >
                Дисквалификация
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-3xl text-gray-400 dark:text-gray-500">TBD</p>
        </div>
      )}
    </div>
  );
}
