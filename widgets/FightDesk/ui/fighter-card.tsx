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
  isLoser = false,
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
  isLoser?: boolean;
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
        shell: 'fight-card-metal fight-card-metal-red',
        text: 'text-red-100/90',
        textScore: 'text-white',
        nameText: 'text-white',
        btnBorder:
          'border-white/60 bg-black/40 text-white hover:bg-black/55',
        plusBtn:
          'border-transparent bg-[var(--common-white)] text-[var(--secondary-red)] shadow-sm hover:bg-[var(--common-white-90)]',
        minusBtn:
          'border-white/60 bg-black/40 text-white hover:bg-black/55',
        actionBtn:
          'border-white/60 bg-black/40 text-white hover:bg-black/55',
        scoreBg: 'border border-white/25 bg-black/30 shadow-inner',
        outcomeBg: 'bg-black/40',
        outcomeText: 'text-red-50/90',
        cornerLabel: 'Красный',
      }
    : {
        shell: 'fight-card-metal fight-card-metal-blue',
        text: 'text-sky-100/90',
        textScore: 'text-white',
        nameText: 'text-white',
        btnBorder:
          'border-white/60 bg-black/40 text-white hover:bg-black/55',
        plusBtn:
          'border-transparent bg-[var(--common-white)] text-[var(--secondary-blue)] shadow-sm hover:bg-[var(--common-white-90)]',
        minusBtn:
          'border-white/60 bg-black/40 text-white hover:bg-black/55',
        actionBtn:
          'border-white/60 bg-black/40 text-white hover:bg-black/55',
        scoreBg: 'border border-white/25 bg-black/30 shadow-inner',
        outcomeBg: 'bg-black/35',
        outcomeText: 'text-sky-50',
        cornerLabel: 'Синий',
      };

  const name = participant ? nameParts(participant) : null;
  const compact = !largeNames;

  return (
    <div
      className={`relative flex min-h-0 min-w-0 flex-1 flex-col rounded-xl ${theme.shell} ${
        isLoser ? 'opacity-45 grayscale-[0.35]' : ''
      }`}
    >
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
                className={`font-fight drop-shadow-[0_1px_2px_rgb(0_0_0_/_0.45)] ${theme.nameText} ${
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
              <div className="mt-1.5 flex min-h-8 flex-wrap items-center gap-1.5">
                {isWinner ? (
                  <div className="flex items-center gap-1.5 rounded-md bg-emerald-400 px-2 py-1 text-emerald-950 shadow-sm">
                    <Trophy className="h-4 w-4" />
                    <span className="text-sm font-bold">Победитель</span>
                    {judgeDecisionReason && isJudgePickOutcome(judgeDecisionReason) ? (
                      <span className="text-xs font-semibold">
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
                    className={`w-full min-w-0 font-bold ${theme.plusBtn} ${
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

          <div className="shrink-0 border-t border-white/20 pt-2">
            <p className={`mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${theme.text}`}>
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
                <span className="sm:hidden">ДСК</span>
                <span className="hidden sm:inline">Дисквалификация</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-4">
          <p className={`text-3xl ${theme.text} opacity-60`}>TBD</p>
        </div>
      )}
    </div>
  );
}
