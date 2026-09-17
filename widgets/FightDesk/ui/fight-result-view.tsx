'use client';

import { Lock, Trophy } from 'lucide-react';

import type { FightDto } from '@/entities/bracket';
import { cn } from '@/shared/lib/utils';

import {
  isDisqualificationOutcome,
  isInjuryOutcome,
} from '../model/fight-helpers';

type Corner = {
  participant: FightDto['participant1'];
  score: number;
  penalty: number;
  surrendered: boolean;
  isWinner: boolean;
  isRed: boolean;
};

function fullName(p: FightDto['participant1']) {
  if (!p) return '—';
  return [p.lastName, p.firstName, p.middleName].filter(Boolean).join(' ');
}

function FighterName({ participant }: { participant: FightDto['participant1'] }) {
  const parts = [participant?.lastName, participant?.firstName, participant?.middleName].filter(Boolean);
  if (parts.length === 0) return <span>—</span>;
  return (
    <>
      {parts.map((part, i) => (
        <span key={i} className="block sm:inline">
          {part}
          {i < parts.length - 1 ? ' ' : null}
        </span>
      ))}
    </>
  );
}

/**
 * Экран просмотра на заблокированном пульте (соревнование завершено):
 * итоговый счёт, победитель и причина решения — крупно, без единого
 * элемента управления.
 */
export function FightResultView({
  fight,
  note,
}: {
  fight: FightDto;
  /** Причина блокировки пульта — мелкой строкой под результатом. */
  note?: string | null;
}) {
  const completed = fight.status === 'COMPLETED';
  // Соревнование уже завершено, а бой так и не начали (или его отменили) —
  // это не «идёт спор», а совсем другой случай: результат не состоялся.
  const neverStarted =
    fight.status === 'SCHEDULED' || fight.status === 'CANCELLED';
  const winnerId = fight.winner?.id ?? null;

  const corners: [Corner, Corner] = [
    {
      participant: fight.participant1,
      score: fight.participant1Score ?? 0,
      penalty: fight.participant1Penalty ?? 0,
      surrendered: fight.participant1Submission,
      isWinner: Boolean(
        fight.participant1 && fight.participant1.id === winnerId,
      ),
      isRed: true,
    },
    {
      participant: fight.participant2,
      score: fight.participant2Score ?? 0,
      penalty: fight.participant2Penalty ?? 0,
      surrendered: fight.participant2Submission,
      isWinner: Boolean(
        fight.participant2 && fight.participant2.id === winnerId,
      ),
      isRed: false,
    },
  ];

  const reason = fight.judgeDecisionReason?.trim() || null;
  const outcome = (() => {
    if (!completed || !fight.winner) return null;
    if (fight.participant1Submission || fight.participant2Submission) {
      return 'Победа — соперник сдался';
    }
    if (isInjuryOutcome(reason)) return 'Победа — травма соперника';
    if (isDisqualificationOutcome(reason)) {
      return 'Победа — дисквалификация соперника';
    }
    if (fight.judgeDecision) {
      return reason ? `Решение судей · ${reason}` : 'Решение судей';
    }
    return 'Победа по очкам';
  })();

  const winnerCorner = corners.find((corner) => corner.isWinner) ?? null;
  const winnerName = fullName(winnerCorner?.participant ?? fight.winner);

  const renderCorner = (corner: Corner) => (
    <div className={cn('min-w-0', corner.isRed ? 'text-right' : 'text-left')}>
      <p
        className="fs-label text-[10px] font-semibold uppercase tracking-[0.12em]"
        style={{ color: corner.isRed ? 'var(--main-red)' : 'var(--main-blue)' }}
      >
        {corner.isRed ? 'Красный' : 'Синий'}
      </p>
      <p
        className="font-fight fs-name text-base font-bold leading-tight max-w-full break-words sm:text-3xl"
        title={fullName(corner.participant)}
      >
        <FighterName participant={corner.participant} />
      </p>
      {corner.participant?.organization ? (
        <p className="fs-org truncate text-[10px] text-muted-foreground sm:text-sm">
          {corner.participant.organization}
        </p>
      ) : null}
      {corner.surrendered ? (
        <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground sm:text-sm">
          Сдался
        </p>
      ) : corner.penalty > 0 ? (
        <p className="mt-0.5 text-[10px] text-muted-foreground sm:text-sm">
          Пенальти: {corner.penalty}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="fs-result flex w-full flex-col items-center gap-3 p-3 max-w-full sm:gap-7 sm:p-6 sm:flex-1 sm:justify-center">
      <div className="grid w-full max-w-3xl grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-6">
        {renderCorner(corners[0])}
        <div className="fs-score flex shrink-0 items-baseline gap-1 font-fight text-4xl font-extrabold leading-none tabular-nums max-w-full sm:gap-3 sm:text-7xl">
          <span>{corners[0].score}</span>
          <span className="text-muted-foreground/50">:</span>
          <span>{corners[1].score}</span>
        </div>
        {renderCorner(corners[1])}
      </div>

      {fight.winner ? (
        <div className="fs-winner flex max-w-full items-center gap-3 rounded-2xl bg-emerald-500/10 px-4 py-3 ring-1 ring-emerald-500/30 sm:gap-4 sm:px-7 sm:py-4">
          <Trophy className="fs-winner-icon h-8 w-8 shrink-0 text-emerald-600 dark:text-emerald-400 sm:h-10 sm:w-10" />
          <div className="min-w-0">
            <p className="fs-label text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Победитель
            </p>
            <p
              className="font-fight fs-name text-xl font-extrabold leading-tight max-w-full break-words sm:text-4xl"
              title={winnerName}
            >
              {winnerName}
            </p>
          </div>
        </div>
      ) : (
        <p className="rounded-xl bg-amber-500/10 px-4 py-2.5 text-center text-base font-semibold text-amber-700 dark:text-amber-300 sm:px-6 sm:py-3 sm:text-xl">
          {completed
            ? 'Победитель не определён'
            : neverStarted
              ? 'Бой не состоялся'
              : 'Бой не завершён — результат не зафиксирован'}
        </p>
      )}

      {outcome ? (
        <p className="fs-outcome text-center text-base font-semibold text-muted-foreground sm:text-2xl">
          {outcome}
        </p>
      ) : null}

      {/* {note ? (
        <p className="flex max-w-full items-start gap-1.5 text-center text-xs text-muted-foreground sm:text-sm">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          {note}
        </p>
      ) : null} */}
    </div>
  );
}
