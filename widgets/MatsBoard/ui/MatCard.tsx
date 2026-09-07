'use client';

import { useState } from 'react';
import type { FightDto } from '@/entities/bracket';
import { Button } from '@/shared/ui/button';
import { Card, CardContent } from '@/shared/ui/card';
import { cn } from '@/shared/lib/utils';
import { ChevronDown, Users } from 'lucide-react';
import {
  fighterCompact,
  isActionableFight,
  isByeFight,
  isLiveFight,
  judgeCompactName,
  matchupTitle,
  type MatView,
} from '../model/mat-fights';

const ACTION_BTN =
  'h-7 w-[4.75rem] shrink-0 px-2 text-xs font-medium';

const JUDGE_CHIP =
  'inline-flex max-w-[8.5rem] truncate rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground/80';

function MatJudges({ judges }: { judges: MatView['judges'] }) {
  const [expanded, setExpanded] = useState(false);
  const list = judges ?? [];

  if (list.length === 0) {
    return (
      <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
        Судьи не назначены
      </p>
    );
  }

  const fullLabel = list.map(judgeCompactName).filter(Boolean).join(', ');
  const canExpand = list.length > 2;

  if (!expanded) {
    const preview = list.slice(0, 2);
    const rest = list.length - preview.length;

    return (
      <button
        type="button"
        className={cn(
          'mt-1.5 flex w-full min-w-0 items-center gap-1 text-left',
          canExpand && 'cursor-pointer hover:opacity-90',
        )}
        title={fullLabel}
        aria-expanded={false}
        onClick={() => {
          if (canExpand) setExpanded(true);
        }}
        disabled={!canExpand}
      >
        {preview.map((assignment) => (
          <span key={assignment.judge.id} className={JUDGE_CHIP}>
            {judgeCompactName(assignment)}
          </span>
        ))}
        {rest > 0 ? (
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
            +{rest}
            <ChevronDown className="h-3 w-3" />
          </span>
        ) : null}
      </button>
    );
  }

  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex max-h-24 min-w-0 flex-wrap gap-1 overflow-y-auto" title={fullLabel}>
        {list.map((assignment) => (
          <span key={assignment.judge.id} className={JUDGE_CHIP}>
            {judgeCompactName(assignment)}
          </span>
        ))}
      </div>
      <button
        type="button"
        className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
        onClick={() => setExpanded(false)}
        aria-expanded
      >
        Свернуть
        <ChevronDown className="h-3 w-3 rotate-180" />
      </button>
    </div>
  );
}

function MatchupLine({ fight }: { fight: FightDto }) {
  const bye = isByeFight(fight);
  const winnerId = fight.winner?.id;
  const completed = fight.status === 'COMPLETED';

  const nameClass = (participant: FightDto['participant1']) =>
    cn(
      'font-medium',
      completed &&
        (winnerId === participant?.id
          ? 'font-semibold text-emerald-700 dark:text-emerald-300'
          : winnerId
            ? 'text-muted-foreground'
            : undefined),
    );

  if (bye) {
    const winner = fight.participant1 ?? fight.participant2;
    return (
      <span className="min-w-0 truncate text-sm" title={matchupTitle(fight)}>
        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
          {winner ? fighterCompact(winner) : '—'}
        </span>
        <span className="ml-1 text-xs text-muted-foreground">автопроход</span>
      </span>
    );
  }

  return (
    <span className="min-w-0 truncate text-sm" title={matchupTitle(fight)}>
      <span className={nameClass(fight.participant1)}>
        {fighterCompact(fight.participant1)}
      </span>
      <span className="mx-1 text-[11px] font-semibold text-muted-foreground">
        vs
      </span>
      <span className={nameClass(fight.participant2)}>
        {fighterCompact(fight.participant2)}
      </span>
    </span>
  );
}

function CompactScore({ fight }: { fight: FightDto }) {
  return (
    <span className="inline-flex w-12 shrink-0 items-center justify-center gap-0.5 rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums">
      {fight.participant1Score ?? 0}
      <span className="text-muted-foreground">:</span>
      {fight.participant2Score ?? 0}
    </span>
  );
}

function FightRow({
  fight,
  onOpen,
  mode,
  locked,
}: {
  fight: FightDto;
  onOpen: (id: string) => void;
  mode: 'upcoming' | 'finished';
  locked?: boolean;
}) {
  const bye = isByeFight(fight);
  const actionLabel =
    mode === 'finished' || locked ? 'Просмотр' : 'Открыть';

  return (
    <div className="flex items-center gap-2 px-2.5 py-1.5">
      <MatchupLine fight={fight} />
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        {mode === 'finished' && !bye ? <CompactScore fight={fight} /> : null}
        {!bye ? (
          <Button
            type="button"
            variant={mode === 'finished' ? 'ghost' : 'outline'}
            size="sm"
            className={cn(
              ACTION_BTN,
              mode === 'finished' && 'text-muted-foreground',
            )}
            title={
              locked && mode === 'upcoming'
                ? 'Сначала завершите текущий бой на ковре'
                : matchupTitle(fight)
            }
            onClick={() => onOpen(fight.id)}
          >
            {actionLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function CollapsibleList({
  label,
  count,
  defaultOpen = false,
  children,
}: {
  label: string;
  count: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span>
          {label} · {count}
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>
      {open ? (
        <div className="overflow-hidden rounded-md border divide-y">
          {children}
        </div>
      ) : null}
    </div>
  );
}

function MatLiveBadge({
  status,
}: {
  status: 'IN_PROGRESS' | 'PAUSED' | null;
}) {
  if (!status) return null;

  if (status === 'PAUSED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-yellow-500/15 px-1.5 py-0.5 text-[10px] font-medium text-yellow-800 dark:text-yellow-300">
        <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
        Пауза
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800 dark:text-emerald-300">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
      Идёт
    </span>
  );
}

export function MatCard({
  mat,
  canManage,
  onAssignJudges,
  onOpenFight,
}: {
  mat: MatView;
  canManage: boolean;
  onAssignJudges: (matId: string) => void;
  onOpenFight: (fightId: string) => void;
}) {
  const liveFight = mat.fights.find(isLiveFight);
  const nextFight = liveFight ?? mat.fights.find(isActionableFight);
  const isLiveNext = Boolean(liveFight);
  const restFights = nextFight
    ? mat.fights.filter((fight) => fight.id !== nextFight.id)
    : mat.fights;
  const upcomingFights = restFights.filter(isActionableFight);
  const finishedFights = restFights.filter((fight) => !isActionableFight(fight));
  const liveStatus =
    liveFight?.status === 'PAUSED'
      ? ('PAUSED' as const)
      : liveFight?.status === 'IN_PROGRESS'
        ? ('IN_PROGRESS' as const)
        : null;

  return (
    <Card
      className={cn(
        'flex h-full flex-col gap-0 py-0',
        isLiveNext && 'ring-1 ring-[var(--main-red)]/30',
      )}
    >
      <div className="flex items-start gap-2 border-b px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="text-sm font-semibold leading-none">{mat.name}</h2>
            <MatLiveBadge status={liveStatus} />
          </div>
          <MatJudges judges={mat.judges} />
        </div>
        {canManage ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 shrink-0 gap-1.5 px-2.5 text-xs"
            onClick={() => onAssignJudges(mat.id)}
          >
            <Users className="h-3.5 w-3.5" />
            Назначить судей
          </Button>
        ) : null}
      </div>

      <CardContent className="flex flex-1 flex-col px-3 py-2.5">
        {mat.fights.length === 0 ? (
          <p className="py-1 text-xs text-muted-foreground">Нет боёв</p>
        ) : (
          <>
            <div className="min-h-[3.25rem]">
              {nextFight ? (
                <div
                  className={cn(
                    'flex items-center gap-2 rounded-md border-l-2 bg-muted/30 py-1.5 pl-2.5 pr-1.5',
                    isLiveNext
                      ? 'border-l-[var(--main-red)]'
                      : 'border-l-muted-foreground/40',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      {isLiveNext
                        ? nextFight.status === 'PAUSED'
                          ? 'Сейчас · пауза'
                          : 'Сейчас'
                        : 'Следующий'}
                    </p>
                    <div className="mt-0.5">
                      <MatchupLine fight={nextFight} />
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className={cn(
                      ACTION_BTN,
                      'border-transparent bg-red-600 text-white shadow-sm hover:bg-red-500 dark:bg-red-500 dark:hover:bg-red-400',
                    )}
                    onClick={() => onOpenFight(nextFight.id)}
                  >
                    Судить
                  </Button>
                </div>
              ) : (
                <p className="flex h-full items-center text-xs text-muted-foreground">
                  Нет активных боёв
                </p>
              )}
            </div>

            {upcomingFights.length > 0 || finishedFights.length > 0 ? (
              <div className="mt-2 space-y-2 border-t pt-2">
                {upcomingFights.length > 0 ? (
                  <div className="space-y-1">
                    <CollapsibleList
                      label="Очередь"
                      count={upcomingFights.length}
                    >
                      {upcomingFights.map((fight) => (
                        <FightRow
                          key={fight.id}
                          fight={fight}
                          onOpen={onOpenFight}
                          mode="upcoming"
                          locked={isLiveNext}
                        />
                      ))}
                    </CollapsibleList>
                    {isLiveNext ? (
                      <p className="text-[11px] leading-snug text-muted-foreground">
                        На ковре идёт бой — следующий можно начать только после
                        его завершения.
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {finishedFights.length > 0 ? (
                  <CollapsibleList
                    label="Завершённые"
                    count={finishedFights.length}
                  >
                    {finishedFights.map((fight) => (
                      <FightRow
                        key={fight.id}
                        fight={fight}
                        onOpen={onOpenFight}
                        mode="finished"
                      />
                    ))}
                  </CollapsibleList>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
