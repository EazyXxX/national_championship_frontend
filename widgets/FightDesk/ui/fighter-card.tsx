'use client';

import { Button } from '@/shared/ui/button';
import { Trophy } from 'lucide-react';
import { type BracketParticipant } from '@/entities/bracket';
import {
  isInjuryOutcome,
  isDisqualificationOutcome,
  isJudgePickOutcome,
} from '@/widgets/FightDesk/model/fight-helpers';

export type Side = 'left' | 'right';

function nameParts(participant: BracketParticipant) {
  const lastName = participant.lastName?.trim() || '';
  const given = [participant.firstName, participant.middleName].filter(Boolean).join(' ');
  return { lastName, given, full: [lastName, given].filter(Boolean).join(' ') };
}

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
  largeNames = false,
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
  largeNames?: boolean;
}) {
  const isRed = side === 'left';
  const theme = isRed
    ? {
        bg: 'bg-red-50 dark:bg-red-950/35',
        border: 'border-red-500 dark:border-red-600',
        accent: 'bg-red-600',
        text: 'text-red-700 dark:text-red-300',
        textScore: 'text-red-950 dark:text-red-50',
        btnBorder:
          'border-red-300 text-red-800 hover:bg-red-100 dark:border-red-600 dark:text-red-200 dark:hover:bg-red-900/50',
        plusBtn:
          'bg-red-600 text-white hover:bg-red-700 border-transparent dark:bg-red-600 dark:hover:bg-red-500',
        minusBtn:
          'border-red-300/80 text-red-800 hover:bg-red-100 dark:border-red-700 dark:text-red-200 dark:hover:bg-red-900/40',
        actionBtn:
          'border-red-400 text-red-900 hover:bg-red-100 dark:border-red-500 dark:text-red-100 dark:hover:bg-red-900/50',
        scoreBg: 'bg-red-100 dark:bg-red-900/55',
        outcomeBg: 'bg-red-100 dark:bg-red-900',
        outcomeText: 'text-red-800 dark:text-red-200',
        cornerLabel: 'Красный',
      }
    : {
        bg: 'bg-blue-50 dark:bg-blue-950/35',
        border: 'border-blue-500 dark:border-blue-600',
        accent: 'bg-blue-600',
        text: 'text-blue-700 dark:text-blue-300',
        textScore: 'text-blue-950 dark:text-blue-50',
        btnBorder:
          'border-blue-300 text-blue-800 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-200 dark:hover:bg-blue-900/50',
        plusBtn:
          'bg-blue-600 text-white hover:bg-blue-700 border-transparent dark:bg-blue-600 dark:hover:bg-blue-500',
        minusBtn:
          'border-blue-300/80 text-blue-800 hover:bg-blue-100 dark:border-blue-700 dark:text-blue-200 dark:hover:bg-blue-900/40',
        actionBtn:
          'border-blue-400 text-blue-900 hover:bg-blue-100 dark:border-blue-500 dark:text-blue-100 dark:hover:bg-blue-900/50',
        scoreBg: 'bg-blue-100 dark:bg-blue-900/55',
        outcomeBg: 'bg-blue-100 dark:bg-blue-900',
        outcomeText: 'text-blue-800 dark:text-blue-200',
        cornerLabel: 'Синий',
      };

  const name = participant ? nameParts(participant) : null;
  const compact = !largeNames;

  return (
    <div
      className={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border-2 ${theme.border} ${theme.bg}`}
    >
      <div className={`h-1.5 w-full shrink-0 ${theme.accent}`} aria-hidden />

      {participant && name ? (
        <div
          className={`flex min-h-0 flex-1 flex-col ${compact ? 'gap-2.5 p-2.5 sm:p-3' : 'gap-3 p-3 sm:p-4'}`}
        >
          <p className={`shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] ${theme.text}`}>
            {theme.cornerLabel}
          </p>

          <div className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-[0.35]" aria-hidden />

            <div className="min-w-0 shrink-0">
              <h2
                className={`font-fight text-gray-900 dark:text-white ${
                  largeNames
                    ? 'text-3xl leading-[1.05] sm:text-4xl lg:text-5xl'
                    : 'text-lg leading-tight sm:text-xl'
                }`}
                title={name.full}
              >
                <span className="block font-bold uppercase tracking-wide">{name.lastName}</span>
                {name.given ? (
                  <span className="mt-0.5 block text-[0.72em] font-semibold tracking-normal normal-case opacity-95">
                    {name.given}
                  </span>
                ) : null}
              </h2>
              {participant.organization ? (
                <p
                  className={`truncate font-medium ${theme.text} ${largeNames ? 'mt-1.5 text-base sm:text-lg' : 'mt-0.5 text-sm'}`}
                >
                  {participant.organization}
                </p>
              ) : null}
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {isWinner ? (
                  <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400">
                    <Trophy className="h-4 w-4" />
                    <span className="text-sm font-semibold">Победитель</span>
                    {judgeDecisionReason && isJudgePickOutcome(judgeDecisionReason) ? (
                      <span className="text-xs font-medium">
                        · {judgeDecisionReason}
                      </span>
                    ) : null}
                  </div>
                ) : null}
                {opponentSubmission ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-sm font-semibold ${theme.outcomeBg} ${theme.outcomeText}`}
                  >
                    Сдался
                  </span>
                ) : null}
                {isInjuryOutcome(judgeDecisionReason) && !isWinner && opponent ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-sm font-semibold ${theme.outcomeBg} ${theme.outcomeText}`}
                  >
                    Травма
                  </span>
                ) : null}
                {isDisqualificationOutcome(judgeDecisionReason) && !isWinner && opponent ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-sm font-semibold ${theme.outcomeBg} ${theme.outcomeText}`}
                  >
                    Дисквалификация
                  </span>
                ) : null}
              </div>
            </div>

            <div className={`shrink-0 ${largeNames ? 'mt-5 sm:mt-6' : 'mt-2.5'}`}>
              <div className={`grid grid-cols-4 ${compact ? 'gap-x-1 gap-y-1.5' : 'gap-x-1.5 gap-y-2.5'}`}>
                <div
                  className={`flex min-w-0 flex-col justify-center gap-1 rounded-lg border ${compact ? 'px-1.5 py-2' : 'px-1.5 py-2.5'} ${theme.btnBorder}`}
                >
                  <span className="text-center text-[10px] font-semibold uppercase tracking-wide opacity-80">
                    Пен
                  </span>
                  <span
                    className={`text-center font-bold tabular-nums leading-none ${compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'}`}
                  >
                    {penalty}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className={`${compact ? 'h-7' : 'h-8'} px-1.5 text-xs ${theme.btnBorder}`}
                      disabled={updatingScores || !canEditScores}
                      onClick={() => onAdjustPenalty(1)}
                    >
                      +1
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className={`${compact ? 'h-7' : 'h-8'} px-1.5 text-xs ${theme.btnBorder}`}
                      disabled={updatingScores || !canEditScores}
                      onClick={() => onAdjustPenalty(-1)}
                    >
                      −1
                    </Button>
                  </div>
                </div>

                <div
                  className={`col-span-3 flex min-w-0 flex-col items-center justify-center rounded-xl ${compact ? 'px-2 py-2' : 'px-3 py-2.5'} ${theme.scoreBg}`}
                >
                  <span className={`text-xs font-semibold uppercase tracking-wide ${theme.text}`}>
                    Очки
                  </span>
                  <span
                    className={`font-bold tabular-nums leading-none ${theme.textScore} ${
                      compact ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-6xl'
                    }`}
                  >
                    {score}
                  </span>
                </div>

                {[1, 2, 3, 4].map((v) => (
                  <Button
                    key={`${side}-plus-${v}`}
                    size="sm"
                    className={`w-full min-w-0 font-bold shadow-sm ${theme.plusBtn} ${
                      compact ? 'h-9 text-base' : 'h-12 text-lg'
                    }`}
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
                    className={`w-full min-w-0 font-semibold ${theme.minusBtn} ${
                      compact ? 'h-8 text-xs' : 'h-9 text-sm'
                    }`}
                    disabled={updatingScores || !canEditScores}
                    onClick={() => onAdjustScore(-v)}
                  >
                    −{v}
                  </Button>
                ))}
              </div>
            </div>

            <div className="min-h-0 flex-1" aria-hidden />
          </div>

          <div className="shrink-0 border-t border-black/10 pt-2 dark:border-white/10">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Досрочный исход
            </p>
            <div className={`grid grid-cols-3 ${compact ? 'gap-1' : 'gap-1.5'}`}>
              <Button
                type="button"
                variant="outline"
                className={`${theme.actionBtn} ${
                  compact
                    ? 'h-8 px-1 text-[11px] leading-tight'
                    : 'h-10 px-1 text-sm'
                }`}
                disabled={updatingScores || !canEditScores}
                onClick={onSurrender}
              >
                Сдался
              </Button>
              <Button
                type="button"
                variant="outline"
                className={`${theme.actionBtn} ${
                  compact
                    ? 'h-8 px-1 text-[11px] leading-tight'
                    : 'h-10 px-1 text-sm'
                }`}
                disabled={updatingScores || !canEditScores || !opponent}
                onClick={onInjury}
              >
                Травма
              </Button>
              <Button
                type="button"
                variant="outline"
                className={`${theme.actionBtn} ${
                  compact
                    ? 'h-8 px-0.5 text-[11px] leading-tight'
                    : 'h-10 px-1 text-sm'
                }`}
                disabled={updatingScores || !canEditScores || !opponent}
                onClick={onDisqualification}
                title="Дисквалификация"
              >
                Дисквалификация
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-4">
          <p className="text-3xl text-gray-400 dark:text-gray-500">TBD</p>
        </div>
      )}
    </div>
  );
}
