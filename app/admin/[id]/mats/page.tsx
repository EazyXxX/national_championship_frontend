'use client';

import { useQuery } from '@apollo/client';
import { useParams, useRouter } from 'next/navigation';
import { useMe } from '@/shared/hooks/useMe';
import { useEffect } from 'react';
import { GET_MY_MATS_BY_EVENT } from '@/entities/bracket/model/queries';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Loader2, Scale, Clock, Users } from 'lucide-react';

type Fight = {
  id: string;
  round: number;
  position: number;
  isFinal: boolean;
  status: string;
  scheduledTime: string | null;
  participant1: {
    id: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
  } | null;
  participant2: {
    id: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
  } | null;
  winner: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
  bracket: {
    id: string;
    weightCategory: {
      id: string;
      label: string;
      weight: number;
      gender: string;
      ageGroup: {
        name: string;
        minAge: number;
        maxAge: number;
      };
      discipline: {
        name: string;
        displayName: string;
      };
    };
  };
};

type Mat = {
  id: string;
  name: string;
  number: number;
  fights: Fight[];
  judges: Array<{
    id: string;
    judge: {
      id: string;
      firstName: string;
      lastName: string;
      middleName: string | null;
    };
    role: string | null;
  }>;
};

const getFightStatusLabel = (status: string) => {
  const statusMap: Record<string, string> = {
    SCHEDULED: 'Запланирован',
    IN_PROGRESS: 'В процессе',
    COMPLETED: 'Завершен',
    CANCELLED: 'Отменен',
  };
  return statusMap[status] || status;
};

const getFightStatusColor = (status: string) => {
  const colorMap: Record<string, string> = {
    SCHEDULED: 'bg-gray-500',
    IN_PROGRESS: 'bg-blue-500',
    COMPLETED: 'bg-green-500',
    CANCELLED: 'bg-red-500',
  };
  return colorMap[status] || 'bg-gray-500';
};

export default function JudgeMatsPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id as string;
  const { data: meData, loading: meLoading } = useMe();

  const isJudge = Boolean(meData?.me?.isJudge);
  const isAuth = Boolean(meData?.me);

  // Проверяем доступ только для судей
  useEffect(() => {
    if (!meLoading && (!isAuth || !isJudge)) {
      router.push('/');
    }
  }, [meLoading, isAuth, isJudge, router]);

  const { data, loading, error } = useQuery(GET_MY_MATS_BY_EVENT, {
    variables: { eventId },
    skip: !eventId || meLoading || !isAuth || !isJudge,
    fetchPolicy: 'cache-and-network',
  });

  if (meLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if (!isAuth || !isJudge) {
    return null; // Редирект произойдет через useEffect
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <p>Ошибка при загрузке ковров: {error.message}</p>
        </div>
      </div>
    );
  }

  const mats: Mat[] = data?.myMatsByEvent || [];

  const handleJudgeFight = (fightId: string) => {
    router.push(`/admin/${eventId}/fights/${fightId}`);
  };

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Мои ковры</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Ковры, на которые вы назначены судьей
          </p>
        </div>

        {mats.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-gray-600 dark:text-gray-400">
                Вы не назначены судьей ни на один ковер для этого события.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {mats.map((mat) => {
              const scheduledFights = mat.fights.filter(
                (f) => f.status === 'SCHEDULED' || f.status === 'IN_PROGRESS'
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
                            Ковер №{mat.number} • {mat.fights.length} {mat.fights.length === 1 ? 'бой' : mat.fights.length < 5 ? 'боя' : 'боев'}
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
                                  <div className="mb-1">
                                    <span className="font-medium">
                                      {nextFight.participant1
                                        ? `${nextFight.participant1.lastName} ${nextFight.participant1.firstName}`
                                        : 'TBD'}
                                    </span>
                                    {' vs '}
                                    <span className="font-medium">
                                      {nextFight.participant2
                                        ? `${nextFight.participant2.lastName} ${nextFight.participant2.firstName}`
                                        : 'TBD'}
                                    </span>
                                  </div>
                                  <div className="text-xs text-gray-600 dark:text-gray-400">
                                    {nextFight.bracket.weightCategory.discipline.displayName} •{' '}
                                    {nextFight.bracket.weightCategory.ageGroup.name} •{' '}
                                    {nextFight.bracket.weightCategory.label} кг
                                  </div>
                                </div>
                              </div>
                              <Button
                                onClick={() => handleJudgeFight(nextFight.id)}
                                className="bg-[var(--main-red)] hover:bg-[var(--secondary-red)]"
                              >
                                Судить бой
                              </Button>
                            </div>
                          </div>
                        )}

                        <div>
                          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                            <Users className="w-5 h-5" />
                            Все бои
                          </h3>
                          <div className="space-y-2">
                            {mat.fights.map((fight) => (
                              <div
                                key={fight.id}
                                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                              >
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span
                                      className={`px-2 py-1 rounded text-xs font-medium ${getFightStatusColor(fight.status)} text-white`}
                                    >
                                      {getFightStatusLabel(fight.status)}
                                    </span>
                                    {fight.isFinal && (
                                      <span className="px-2 py-1 rounded text-xs font-medium border border-yellow-500 text-yellow-700 dark:text-yellow-400">
                                        Финал
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-sm">
                                    <span className="font-medium">
                                      {fight.participant1
                                        ? `${fight.participant1.lastName} ${fight.participant1.firstName}`
                                        : 'TBD'}
                                    </span>
                                    {' vs '}
                                    <span className="font-medium">
                                      {fight.participant2
                                        ? `${fight.participant2.lastName} ${fight.participant2.firstName}`
                                        : 'TBD'}
                                    </span>
                                  </div>
                                  <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                    Раунд {fight.round}, Позиция {fight.position} •{' '}
                                    {fight.bracket.weightCategory.discipline.displayName} •{' '}
                                    {fight.bracket.weightCategory.label} кг
                                  </div>
                                </div>
                                <Button
                                  onClick={() => handleJudgeFight(fight.id)}
                                  variant="outline"
                                  size="sm"
                                  disabled={fight.status === 'COMPLETED' || fight.status === 'CANCELLED'}
                                >
                                  Судить
                                </Button>
                              </div>
                            ))}
                          </div>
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
    </div>
  );
}

