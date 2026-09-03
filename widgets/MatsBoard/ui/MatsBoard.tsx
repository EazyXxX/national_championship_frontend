'use client';

import { useParams, useRouter } from 'next/navigation';
import { useMe } from '@/entities/user';
import { useEvent } from '@/entities/event';
import { useEffect, useMemo } from 'react';
import { useEventFights, useMyMatsByEvent, type FightDto } from '@/entities/bracket';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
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
};

const getFightStatusLabel = (status: string) => {
  const statusMap: Record<string, string> = {
    SCHEDULED: 'Запланирован',
    IN_PROGRESS: 'В процессе',
    PAUSED: 'Пауза',
    COMPLETED: 'Завершен',
    CANCELLED: 'Отменен',
  };
  return statusMap[status] || status;
};

const getFightStatusColor = (status: string) => {
  const colorMap: Record<string, string> = {
    SCHEDULED: 'bg-gray-500',
    IN_PROGRESS: 'bg-blue-500',
    PAUSED: 'bg-yellow-500',
    COMPLETED: 'bg-green-500',
    CANCELLED: 'bg-red-500',
  };
  return colorMap[status] || 'bg-gray-500';
};

export default function JudgeMatsPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id as string;
  const { me, loading: meLoading } = useMe();
  const { data: event, loading: eventLoading } = useEvent(eventId);

  const user = me;
  const isJudge = Boolean(user?.isJudge);
  const isAdmin = Boolean(user?.isAdmin || user?.isSuperAdmin);
  const isCreator = Boolean(
    user &&
      event &&
      (event.createdBy?.id === user.id || event.userId === user.id),
  );
  const canAccess = isJudge || isAdmin || isCreator;
  const isAuth = Boolean(user);

  useEffect(() => {
    if (meLoading || eventLoading) return;
    if (!isAuth || !canAccess) {
      router.push('/');
    }
  }, [meLoading, eventLoading, isAuth, canAccess, router]);

  const {
    data: mats,
    loading: matsLoading,
    error: matsError,
  } = useMyMatsByEvent(eventId, {
    enabled: Boolean(eventId) && !meLoading && !eventLoading && canAccess,
  });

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

  if (meLoading || eventLoading || matsLoading || fightsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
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

  return (
    <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Мои ковры</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Ковры, на которые вы назначены судьей
          </p>
        </div>

        {matsWithFights.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-gray-600 dark:text-gray-400">
                Вы не назначены судьей ни на один ковер для этого события.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {matsWithFights.map((mat) => {
              const scheduledFights = mat.fights.filter(
                (f) =>
                  f.status === 'SCHEDULED' ||
                  f.status === 'IN_PROGRESS' ||
                  f.status === 'PAUSED',
              );
              const nextFight = scheduledFights[0];

              return (
                <Card key={mat.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Scale className="w-6 h-6 text-[var(--main-red)]" />
                        <div>
                          <CardTitle>{mat.name}</CardTitle>
                          <CardDescription>
                            Ковер №{mat.number} • {mat.fights.length}{' '}
                            {mat.fights.length === 1
                              ? 'бой'
                              : mat.fights.length < 5
                                ? 'боя'
                                : 'боев'}
                          </CardDescription>
                        </div>
                      </div>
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
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                  <span className="font-semibold text-blue-900 dark:text-blue-100">
                                    Следующий бой
                                  </span>
                                </div>
                                <div className="text-sm text-gray-700 dark:text-gray-300">
                                  <Users className="w-4 h-4 inline mr-1" />
                                  {nextFight.participant1
                                    ? `${nextFight.participant1.lastName} ${nextFight.participant1.firstName}`
                                    : '—'}{' '}
                                  vs{' '}
                                  {nextFight.participant2
                                    ? `${nextFight.participant2.lastName} ${nextFight.participant2.firstName}`
                                    : '—'}
                                </div>
                              </div>
                              <Button
                                onClick={() => handleJudgeFight(nextFight.id)}
                                className="bg-[var(--main-red)] hover:bg-[var(--secondary-red)]"
                              >
                                Судить
                              </Button>
                            </div>
                          </div>
                        )}

                        <div className="space-y-2">
                          {mat.fights.map((fight) => (
                            <div
                              key={fight.id}
                              className="flex items-center justify-between border rounded-lg p-3 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                              onClick={() => handleJudgeFight(fight.id)}
                            >
                              <div>
                                <div className="font-medium">
                                  Раунд {fight.round} • Позиция {fight.position}
                                  {fight.isFinal ? ' • Финал' : ''}
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">
                                  {fight.participant1
                                    ? `${fight.participant1.lastName} ${fight.participant1.firstName}`
                                    : '—'}{' '}
                                  vs{' '}
                                  {fight.participant2
                                    ? `${fight.participant2.lastName} ${fight.participant2.firstName}`
                                    : '—'}
                                </div>
                              </div>
                              <span
                                className={`text-xs text-white px-2 py-1 rounded ${getFightStatusColor(fight.status)}`}
                              >
                                {getFightStatusLabel(fight.status)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
    </div>
  );
}
