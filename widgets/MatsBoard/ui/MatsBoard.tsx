'use client';

import { useParams, useRouter } from 'next/navigation';
import { canAccessEventAdmin, useMe } from '@/entities/user';
import { useEvent } from '@/entities/event';
import { useEffect, useMemo, useState } from 'react';
import {
  assignJudgeToMat,
  getFightStatusColor,
  getFightStatusLabel,
  getJudgesByEvent,
  removeJudgeFromMat,
  useEventFights,
  useMatsByEvent,
  useMyMatsByEvent,
  type FightDto,
  type MatDto,
  JudgeNameBadge,
  JudgeSelectChips,
} from '@/entities/bracket';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Modal, ModalActions } from '@/shared/ui/modal';
import { BackToStagesLink } from '@/shared/ui/back-to-stages-link';
import { notify } from '@/shared/ui/notify';
import { ApiError } from '@/shared/api/http';
import { cn } from '@/shared/lib/utils';
import { Loader2, Scale, Clock, Users } from 'lucide-react';

type Fight = FightDto & {
  bracket: NonNullable<FightDto['bracket']> & {
    weightCategory: NonNullable<NonNullable<FightDto['bracket']>['weightCategory']>;
  };
};

type MatView = {
  id: string;
  name: string;
  number: number;
  fights: Fight[];
  judges: MatDto['judges'];
};

export default function JudgeMatsPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id as string;
  const { me, loading: meLoading } = useMe();
  const { data: event, loading: eventLoading } = useEvent(eventId);

  const isJudge = Boolean(me?.isJudge);
  const canManage = canAccessEventAdmin(me, event);
  const seeAllMats = canManage;
  const canAccess = isJudge || canManage;
  const isAuth = Boolean(me);

  useEffect(() => {
    if (meLoading || eventLoading) return;
    if (!isAuth || !canAccess) {
      router.push('/');
    }
  }, [meLoading, eventLoading, isAuth, canAccess, router]);

  const ready = Boolean(eventId) && !meLoading && !eventLoading && canAccess;
  const allMatsQuery = useMatsByEvent(seeAllMats ? eventId : undefined);
  const myMatsQuery = useMyMatsByEvent(eventId, {
    enabled: ready && !seeAllMats,
  });
  const mats = seeAllMats ? allMatsQuery.data : myMatsQuery.data;
  const matsLoading = seeAllMats ? allMatsQuery.loading : myMatsQuery.loading;
  const matsError = seeAllMats ? allMatsQuery.error : myMatsQuery.error;
  const refetchMats = seeAllMats ? allMatsQuery.refetch : myMatsQuery.refetch;

  const { data: eventJudges } = useAsyncResource(
    () => getJudgesByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) && canManage },
  );

  const [judgesMatDialogOpen, setJudgesMatDialogOpen] = useState(false);
  const [selectedMat, setSelectedMat] = useState<MatDto | null>(null);
  const [selectedMatJudges, setSelectedMatJudges] = useState<string[]>([]);
  const [savingJudges, setSavingJudges] = useState(false);

  const {
    data: fights,
    loading: fightsLoading,
    error: fightsError,
  } = useEventFights(eventId, undefined, {
    enabled: Boolean(eventId) && !meLoading && !eventLoading && canAccess,
  });

  const matsWithFights: MatView[] = useMemo(() => {
    const fightList = fights || [];
    return (mats || []).map((mat) => ({
      id: mat.id,
      name: mat.name,
      number: mat.number,
      judges: mat.judges ?? [],
      fights: fightList
        .filter((f) => f.mat?.id === mat.id)
        .map((f) => f as Fight)
        .sort((a, b) => {
          const ta = a.scheduledTime ? new Date(a.scheduledTime).getTime() : 0;
          const tb = b.scheduledTime ? new Date(b.scheduledTime).getTime() : 0;
          return ta - tb || a.round - b.round || a.position - b.position;
        }),
    }));
  }, [mats, fights]);

  useEffect(() => {
    if (judgesMatDialogOpen && selectedMat) {
      const current = (mats || []).find((mat) => mat.id === selectedMat.id);
      setSelectedMatJudges(
        (current?.judges ?? selectedMat.judges ?? []).map((j) => j.judge.id),
      );
    }
  }, [judgesMatDialogOpen, selectedMat, mats]);

  if (meLoading || eventLoading || matsLoading || fightsLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if (!isAuth || !canAccess) {
    return null;
  }

  if (matsError || fightsError) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
        <p>
          Ошибка при загрузке ковров:{' '}
          {(matsError || fightsError)?.message}
        </p>
      </div>
    );
  }

  const handleJudgeFight = (fightId: string) => {
    router.push(`/admin/${eventId}/fights/${fightId}`);
  };

  const openMatJudgesDialog = (matId: string) => {
    const mat = (mats || []).find((item) => item.id === matId);
    if (!mat) return;
    setSelectedMat(mat);
    setSelectedMatJudges((mat.judges ?? []).map((j) => j.judge.id));
    setJudgesMatDialogOpen(true);
  };

  const handleAssignJudgesToMat = async () => {
    if (!selectedMat) return;
    setSavingJudges(true);
    try {
      const current = (selectedMat.judges ?? []).map((j) => j.judge.id);
      for (const judgeId of selectedMatJudges) {
        if (!current.includes(judgeId)) {
          await assignJudgeToMat(selectedMat.id, judgeId);
        }
      }
      for (const judgeId of current) {
        if (!selectedMatJudges.includes(judgeId)) {
          await removeJudgeFromMat(selectedMat.id, judgeId);
        }
      }
      notify.success('Судьи назначены на ковёр');
      setJudgesMatDialogOpen(false);
      setSelectedMat(null);
      await refetchMats();
    } catch (error: unknown) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : 'Ошибка при назначении судей',
      );
    } finally {
      setSavingJudges(false);
    }
  };

  return (
    <div>
        <div className="mb-8">
          <h1 className="text-2xl font-bold sm:text-3xl">
            {canManage ? 'Ковры' : 'Мои ковры'}
          </h1>
          <BackToStagesLink eventId={eventId} />
          <p className="mt-2 text-muted-foreground">
            {canManage
              ? 'Назначение судей на ковры и бои соревнования'
              : 'Ковры, на которые вы назначены судьёй'}
          </p>
        </div>

        {matsWithFights.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">
                {canManage
                  ? 'Ковры ещё не созданы. Добавьте их в разделе «Управление».'
                  : 'Вы не назначены судьёй ни на один ковёр для этого события.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {matsWithFights.map((mat) => {
              const scheduledFights = mat.fights.filter(
                (f) =>
                  !(f.isBye && (!f.participant1 || !f.participant2)) &&
                  (f.status === 'SCHEDULED' ||
                    f.status === 'IN_PROGRESS' ||
                    f.status === 'PAUSED'),
              );
              const nextFight = scheduledFights[0];
              const judgeBadges = mat.judges
                .map((assignment) => ({
                  id: assignment.judge.id,
                  name: [assignment.judge.lastName, assignment.judge.firstName]
                    .filter(Boolean)
                    .join(' '),
                }))
                .filter((item) => item.name);

              return (
                <Card key={mat.id}>
                  <CardHeader>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-center gap-3">
                        <Scale className="w-6 h-6 shrink-0 text-[var(--main-red)]" />
                        <div>
                          <CardTitle>{mat.name}</CardTitle>
                          <CardDescription>
                            Ковёр №{mat.number} • {mat.fights.length}{' '}
                            {mat.fights.length === 1
                              ? 'бой'
                              : mat.fights.length < 5
                                ? 'боя'
                                : 'боёв'}
                          </CardDescription>
                          <div className="mt-2">
                            {judgeBadges.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {judgeBadges.map((judge) => (
                                  <JudgeNameBadge key={judge.id}>
                                    {judge.name}
                                  </JudgeNameBadge>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-amber-700 dark:text-amber-300">
                                Судьи на ковёр не назначены
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      {canManage ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-fit gap-1.5"
                          onClick={() => openMatJudgesDialog(mat.id)}
                        >
                          <Users className="h-4 w-4" />
                          Назначить судей
                        </Button>
                      ) : null}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {mat.fights.length === 0 ? (
                      <p className="text-gray-600 dark:text-gray-400 text-center py-4">
                        На этом ковре пока нет боев
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {nextFight && (
                          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                  <span className="font-semibold text-blue-900 dark:text-blue-100">
                                    Следующий бой
                                  </span>
                                </div>
                                <div className="truncate text-sm text-gray-700 dark:text-gray-300">
                                  {nextFight.participant1
                                    ? `${nextFight.participant1.lastName} ${nextFight.participant1.firstName}`
                                    : 'TBD'}{' '}
                                  vs{' '}
                                  {nextFight.participant2
                                    ? `${nextFight.participant2.lastName} ${nextFight.participant2.firstName}`
                                    : 'TBD'}
                                </div>
                              </div>
                              <Button
                                onClick={() => handleJudgeFight(nextFight.id)}
                                disabled={!nextFight.participant1 || !nextFight.participant2}
                                className="h-7 bg-[var(--main-red)] px-3 text-xs hover:bg-[var(--secondary-red)] disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Судить
                              </Button>
                            </div>
                          </div>
                        )}

                        <div className="space-y-2">
                          {mat.fights.map((fight) => {
                            const isBye =
                              fight.isBye &&
                              (!fight.participant1 || !fight.participant2);
                            const byeWinner = isBye
                              ? (fight.participant1 ?? fight.participant2)
                              : null;
                            return (
                              <div
                                key={fight.id}
                                className={cn(
                                  'flex items-center justify-between gap-3 border rounded-lg p-3 transition-colors',
                                  isBye
                                    ? 'bg-emerald-50/60 dark:bg-emerald-900/10'
                                    : 'hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer',
                                )}
                                onClick={() => handleJudgeFight(fight.id)}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs text-muted-foreground">
                                    {fight.isFinal ? 'Финал' : `Раунд ${fight.round}`} • Позиция {fight.position}
                                  </div>
                                  <div className="truncate text-sm">
                                    {isBye ? (
                                      <>
                                        <span className="font-medium">
                                          {byeWinner
                                            ? `${byeWinner.lastName} ${byeWinner.firstName}`
                                            : '—'}
                                        </span>
                                        <span className="ml-1.5 italic text-muted-foreground">
                                          — автоматический проход в следующий раунд
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <span
                                          className={cn(
                                            'font-medium',
                                            fight.status === 'COMPLETED' &&
                                              fight.winner?.id !== fight.participant1?.id &&
                                              'text-muted-foreground',
                                          )}
                                        >
                                          {fight.participant1
                                            ? `${fight.participant1.lastName} ${fight.participant1.firstName}`
                                            : 'TBD'}
                                        </span>
                                        <span className="mx-1.5 text-xs font-semibold text-muted-foreground">vs</span>
                                        <span
                                          className={cn(
                                            'font-medium',
                                            fight.status === 'COMPLETED' &&
                                              fight.winner?.id !== fight.participant2?.id &&
                                              'text-muted-foreground',
                                          )}
                                        >
                                          {fight.participant2
                                            ? `${fight.participant2.lastName} ${fight.participant2.firstName}`
                                            : 'TBD'}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                                {isBye ? (
                                  <span className="shrink-0 inline-flex h-7 items-center whitespace-nowrap rounded-full bg-emerald-600 px-3 text-xs font-medium text-white">
                                    Прошёл автоматически
                                  </span>
                                ) : (
                                  <span
                                    className={cn(
                                      'shrink-0 inline-flex h-7 items-center whitespace-nowrap rounded-full px-3 text-xs font-medium text-white',
                                      getFightStatusColor(fight.status),
                                    )}
                                  >
                                    {getFightStatusLabel(fight.status)}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

      <Modal
        open={judgesMatDialogOpen}
        onOpenChange={setJudgesMatDialogOpen}
        title={`Судьи на ковре «${selectedMat?.name ?? ''}»`}
        description="Выбранные судьи выделены цветом. Нажмите ещё раз, чтобы убрать."
        contentClassName="max-w-md"
        footer={
          <ModalActions
            confirmLabel="Сохранить"
            confirmPendingLabel="Сохранение..."
            pending={savingJudges}
            onCancel={() => setJudgesMatDialogOpen(false)}
            onConfirm={() => void handleAssignJudgesToMat()}
          />
        }
      >
        <div className="max-h-[360px] overflow-y-auto py-1">
          {(eventJudges ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Сначала назначьте судей на соревнование в разделе «Управление».
            </p>
          ) : (
            <JudgeSelectChips
              judges={eventJudges ?? []}
              selectedIds={selectedMatJudges}
              onToggle={(id) => {
                setSelectedMatJudges((current) =>
                  current.includes(id)
                    ? current.filter((judgeId) => judgeId !== id)
                    : [...current, id],
                );
              }}
              nameOf={(judge) =>
                [judge.lastName, judge.firstName, judge.middleName]
                  .filter(Boolean)
                  .join(' ')
              }
            />
          )}
        </div>
      </Modal>
    </div>
  );
}
