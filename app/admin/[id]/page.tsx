'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/shared/ui/button';
import { BracketVisualization } from '@/entities/bracket/ui/BracketVisualization';
import { Modal } from '@/shared/ui/modal';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { InfoIcon, Loader2, Trash2, Info } from 'lucide-react';
import { useAsyncResource } from '@/shared/hooks/useAsyncResource';
import {
  deleteBracket,
  generateBrackets,
  getBracketsByEvent,
  type BracketDto,
} from '@/entities/bracket/api/brackets';
import {
  endEvent,
  getEvent,
  getCompetitionRegistrationsByEvent,
  getEventRegistrationsByEvent,
} from '@/entities/event/api/events';
import { ApiError } from '@/shared/api/http';

export default function EventAdminPage() {
  const params = useParams();
  const eventId = params?.id as string;
  const router = useRouter();
  const [isGenerateDialogOpen, setIsGenerateDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEndEventDialogOpen, setIsEndEventDialogOpen] = useState(false);
  const [bracketToDelete, setBracketToDelete] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [endingEvent, setEndingEvent] = useState(false);

  const {
    data: brackets,
    loading,
    refetch,
  } = useAsyncResource(() => getBracketsByEvent(eventId), [eventId], {
    enabled: Boolean(eventId),
  });

  const { data: eventData, refetch: refetchEvent } = useAsyncResource(
    () => getEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) },
  );

  const { data: eventRegistrations } = useAsyncResource(
    () => getEventRegistrationsByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) },
  );

  const { data: competitionRegistrations } = useAsyncResource(
    () => getCompetitionRegistrationsByEvent(eventId),
    [eventId],
    { enabled: Boolean(eventId) },
  );

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generateBrackets(eventId);
      toast.success('Сетки успешно сформированы!');
      setIsGenerateDialogOpen(false);
      await refetch();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Ошибка при формировании сеток',
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async () => {
    if (!bracketToDelete) return;
    setDeleting(true);
    try {
      await deleteBracket(eventId, bracketToDelete);
      toast.success('Сетка удалена');
      setIsDeleteDialogOpen(false);
      setBracketToDelete(null);
      await refetch();
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : 'Ошибка при удалении сетки',
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleEndEvent = async () => {
    setEndingEvent(true);
    try {
      await endEvent(eventId);
      toast.success('Соревнование успешно завершено');
      setIsEndEventDialogOpen(false);
      await refetchEvent();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Ошибка при завершении соревнования',
      );
    } finally {
      setEndingEvent(false);
    }
  };

  const list: BracketDto[] = brackets || [];
  const isEventOver = eventData?.isOver || false;
  const totalRegistrations = eventRegistrations?.length || 0;
  const weighedCount = competitionRegistrations?.length || 0;

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg shadow-lg p-6">
          <div className="flex items-start gap-3 mb-4">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Инструкция по администрированию соревнования
            </h2>
          </div>
          <div className="space-y-4 text-gray-700 dark:text-gray-300">
            <div className="flex gap-3">
              <span className="font-semibold text-blue-600 dark:text-blue-400 flex-shrink-0">1.</span>
              <p><strong>Определение ковров:</strong> Сначала создатель соревнования должен определить и настроить ковры, на которых будут проходить бои.</p>
            </div>
            <div className="flex gap-3">
              <span className="font-semibold text-blue-600 dark:text-blue-400 flex-shrink-0">2.</span>
              <p><strong>Назначение судей:</strong> Затем необходимо назначить судей на соревнование. Каждый судья будет работать на определенном ковре.</p>
            </div>
            <div className="flex gap-3">
              <span className="font-semibold text-blue-600 dark:text-blue-400 flex-shrink-0">3.</span>
              <p><strong>Взвешивание:</strong> На самом соревновании нужно провести взвешивание участников для определения их весовых категорий.</p>
            </div>
            <div className="flex gap-3">
              <span className="font-semibold text-blue-600 dark:text-blue-400 flex-shrink-0">4.</span>
              <p><strong>Формирование турнирных сеток:</strong> После взвешивания сформируйте турнирные сетки для каждой весовой категории.</p>
            </div>
            <div className="flex gap-3">
              <span className="font-semibold text-blue-600 dark:text-blue-400 flex-shrink-0">5.</span>
              <p><strong>Проведение боев:</strong> Судьи на коврах судят бои и вносят свои оценки по сеткам. Результаты боев автоматически обновляются в системе.</p>
            </div>
            <div className="flex gap-3">
              <span className="font-semibold text-blue-600 dark:text-blue-400 flex-shrink-0">6.</span>
              <p><strong>Печать грамот:</strong> В процессе боев админ соревнования может печатать грамоты для спортсменов, в чьих категориях бои уже прошли и видны победители.</p>
            </div>
          </div>
        </div>

        <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <Info className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            <span className="text-lg font-semibold text-gray-900 dark:text-white">
              Взвешено участников: <span className="text-[var(--main-red)] dark:text-[var(--main-red)]">{weighedCount}</span> / <span className="text-gray-600 dark:text-gray-400">{totalRegistrations}</span>
            </span>
          </div>
        </div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Турнирные сетки</h1>
          <Button
            onClick={() => setIsGenerateDialogOpen(true)}
            disabled={loading || generating || list.length > 0}
            className="bg-[var(--main-red)] hover:bg-[var(--secondary-red)]"
          >
            {generating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Формирование...
              </>
            ) : (
              'Сформировать сетки'
            )}
          </Button>
        </div>

        {list.length === 0 && !loading && (
          <Alert className="mb-6">
            <InfoIcon className="h-4 w-4" />
            <AlertDescription>
              Сетки еще не сформированы. Нажмите кнопку &quot;Сформировать сетки&quot; для создания турнирных сеток.
            </AlertDescription>
          </Alert>
        )}

        {loading && (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--main-red)]" />
          </div>
        )}

        {!loading && list.length > 0 && (
          <div className="space-y-8">
            {list.map((bracket) => (
              <div
                key={bracket.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h2 className="text-xl font-semibold mb-2">
                      {bracket.weightCategory.discipline.displayName} -{' '}
                      {bracket.weightCategory.ageGroup.name} -{' '}
                      {bracket.weightCategory.gender === 'MALE' ? 'Мужчины' : 'Женщины'} -{' '}
                      {bracket.weightCategory.label} кг
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Размер сетки: {bracket.bracketSize} участников
                      {bracket.startTime && (
                        <> • Начало: {new Date(bracket.startTime).toLocaleString('ru-RU')}</>
                      )}
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setBracketToDelete(bracket.id);
                      setIsDeleteDialogOpen(true);
                    }}
                    disabled={deleting}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Удалить
                  </Button>
                </div>
                <BracketVisualization
                  bracket={bracket}
                  onFightClick={(fightId) => {
                    router.push(`/admin/${eventId}/fights/${fightId}`);
                  }}
                />
              </div>
            ))}
          </div>
        )}

        <Modal
          open={isGenerateDialogOpen}
          onOpenChange={setIsGenerateDialogOpen}
          title="Формирование турнирных сеток"
          description="Будет создана олимпийская система сеток для всех категорий с одобренными регистрациями."
          footer={
            <>
              <Button
                variant="outline"
                onClick={() => setIsGenerateDialogOpen(false)}
                disabled={generating}
              >
                Отмена
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={generating}
                className="bg-[var(--main-red)] hover:bg-[var(--secondary-red)]"
              >
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Формирование...
                  </>
                ) : (
                  'Сформировать'
                )}
              </Button>
            </>
          }
        >
          <div className="mt-2">
            <p className="text-sm text-muted-foreground mb-2">Убедитесь, что:</p>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>Созданы ковры для соревнования</li>
              <li>Назначены судьи на ковры</li>
              <li>Есть одобренные регистрации участников</li>
            </ul>
            <p className="text-sm text-muted-foreground mt-2">Продолжить?</p>
          </div>
        </Modal>

        <Modal
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
          title="Удаление сетки"
          description="Вы уверены, что хотите удалить эту сетку? Это действие нельзя отменить. Все бои в этой сетке также будут удалены."
          footer={
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setBracketToDelete(null);
                }}
                disabled={deleting}
              >
                Отмена
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Удаление...
                  </>
                ) : (
                  'Удалить'
                )}
              </Button>
            </>
          }
        >
          <></>
        </Modal>

        <div className="mt-10 flex justify-center">
          <Button
            onClick={() => setIsEndEventDialogOpen(true)}
            disabled={endingEvent || isEventOver}
            className="w-full max-w-xl bg-[var(--main-red)] hover:bg-[var(--secondary-red)] text-white text-lg py-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isEventOver ? 'Соревнование завершено' : 'Завершить соревнование'}
          </Button>
        </div>

        <Modal
          open={isEndEventDialogOpen}
          onOpenChange={setIsEndEventDialogOpen}
          title="Завершение соревнования"
          description="Вы уверены, что хотите завершить это соревнование? Это действие нельзя отменить. После завершения соревнование будет помечено как завершенное."
          footer={
            <>
              <Button
                variant="outline"
                onClick={() => setIsEndEventDialogOpen(false)}
                disabled={endingEvent}
              >
                Отмена
              </Button>
              <Button
                onClick={handleEndEvent}
                disabled={endingEvent}
                className="bg-[var(--main-red)] hover:bg-[var(--secondary-red)]"
              >
                {endingEvent ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Завершение...
                  </>
                ) : (
                  'Завершить соревнование'
                )}
              </Button>
            </>
          }
        >
          <></>
        </Modal>
      </div>
    </div>
  );
}
