'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { useMe } from '@/entities/user/model/useMe';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import { getBracketsByEvent } from '@/entities/bracket/api/brackets';
import type { BracketDto } from '@/entities/bracket/model/types';
import { Loader } from '@/shared/ui/loader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Trophy } from 'lucide-react';

export default function AwardsPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id as string;

  const { data: meData, loading: meLoading } = useMe();
  const { data, loading, error } = useAsyncResource(
    () => getBracketsByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) },
  );

  const isAuth = Boolean(meData?.me);
  const isAdmin = Boolean(meData?.me?.isAdmin ?? meData?.me?.isSuperAdmin);

  useEffect(() => {
    if (!meLoading && (!isAuth || !isAdmin)) {
      router.push('/');
    }
  }, [meLoading, isAuth, isAdmin, router]);

  const completedCategories = useMemo(() => {
    const brackets: BracketDto[] = data ?? [];
    return brackets.filter((bracket) => {
      const fights = bracket.fights ?? [];
      if (fights.length === 0) return false;
      return fights.every((f) => f.status === 'COMPLETED');
    });
  }, [data]);

  if (meLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  if (!isAuth || !isAdmin) {
    return null;
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded">
          Ошибка при загрузке данных: {error.message}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Награждение</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Категории, в которых все бои завершены. Здесь можно будет формировать грамоты с указанием места в соревновании.
        </p>
      </div>

      {completedCategories.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-gray-500 dark:text-gray-400 text-center py-8">
              Пока нет категорий с полностью завершёнными боями. Завершите все бои в категории, чтобы она появилась в списке.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {completedCategories.map((bracket) => {
            const wc = bracket.weightCategory;
            const label = `${wc.discipline?.displayName ?? wc.discipline?.name ?? ''} • ${wc.ageGroup?.name ?? ''} • ${wc.gender === 'MALE' ? 'Мужчины' : 'Женщины'} • ${wc.label ?? ''} кг`;
            return (
              <Card key={bracket.id}>
                <CardHeader className="py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                      <Trophy className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{label}</CardTitle>
                      <CardDescription>
                        Сетка завершена • {bracket.fights.length} боев
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pb-4 pt-0">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Формирование грамот для этой категории будет доступно позже.
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </ul>
      )}
    </div>
  );
}
