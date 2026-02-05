'use client';

import { useQuery, useMutation } from '@apollo/client';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/shared/ui/button';
import { GET_BRACKETS_BY_EVENT } from '@/entities/bracket/model/queries';
import { GENERATE_BRACKETS_FOR_EVENT, DELETE_BRACKET } from '@/entities/bracket/model/mutations';
import { BracketVisualization } from '@/entities/bracket/ui/BracketVisualization';
import { GET_EVENT_REGISTRATIONS_BY_EVENT, GET_EVENT } from '@/entities/event/model/queries';
import { GET_COMPETITION_REGISTRATIONS_BY_EVENT } from '@/entities/participant/model/queries';
import { END_EVENT } from '@/entities/event/model/mutations';
import { Modal } from '@/shared/ui/modal';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { InfoIcon, Loader2, Trash2, Info } from 'lucide-react';

type BracketItem = {
  id: string;
  bracketSize: number;
  startTime?: string | null;
  fights: Array<{
    id: string;
    round: number;
    position: number;
    isFinal: boolean;
    participant1: {
      id: string;
      firstName: string;
      lastName: string;
      middleName?: string | null;
    } | null;
    participant2: {
      id: string;
      firstName: string;
      lastName: string;
      middleName?: string | null;
    } | null;
    winner: {
      id: string;
      firstName: string;
      lastName: string;
      middleName?: string | null;
    } | null;
    isBye: boolean;
    scheduledTime: string | null;
    status: string;
    mat: {
      id: string;
      name: string;
      number: number;
    } | null;
  }>;
  weightCategory: {
    discipline: { displayName: string };
    ageGroup: { name: string };
    gender: 'MALE' | 'FEMALE';
    label: string;
  };
};

export default function EventAdminPage() {
  const params = useParams();
  const eventId = params?.id as string;
  const router = useRouter();
  const [isGenerateDialogOpen, setIsGenerateDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEndEventDialogOpen, setIsEndEventDialogOpen] = useState(false);
  const [bracketToDelete, setBracketToDelete] = useState<string | null>(null);

  const { data, loading, refetch } = useQuery(GET_BRACKETS_BY_EVENT, {
    variables: { eventId },
  });

  const { data: eventRegistrationsData } = useQuery(GET_EVENT_REGISTRATIONS_BY_EVENT, {
    variables: { eventId },
  });

  const { data: competitionRegistrationsData } = useQuery(GET_COMPETITION_REGISTRATIONS_BY_EVENT, {
    variables: { eventId },
  });

  const { data: eventData } = useQuery(GET_EVENT, {
    variables: { eventId },
  });

  const [generateBrackets, { loading: generating }] = useMutation(GENERATE_BRACKETS_FOR_EVENT, {
    onCompleted: () => {
      toast.success('Сетки успешно сформированы!');
      setIsGenerateDialogOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || 'Ошибка при формировании сеток');
    },
  });

  const [deleteBracket, { loading: deleting }] = useMutation(DELETE_BRACKET, {
    onCompleted: () => {
      toast.success('Сетка удалена');
      setIsDeleteDialogOpen(false);
      setBracketToDelete(null);
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || 'Ошибка при удалении сетки');
    },
  });

  const [endEventMutation, { loading: endingEvent }] = useMutation(END_EVENT, {
    onCompleted: () => {
      toast.success('Соревнование успешно завершено');
      setIsEndEventDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error.message || 'Ошибка при завершении соревнования');
    },
    refetchQueries: [{ query: GET_EVENT, variables: { eventId } }],
  });

  const handleGenerate = () => {
    generateBrackets({
      variables: { eventId },
    });
  };

  const handleDelete = () => {
    if (bracketToDelete) {
      deleteBracket({
        variables: { id: bracketToDelete },
      });
    }
  };

  const brackets = data?.bracketsByEvent || [];
  const isEventOver = eventData?.event?.isOver || false;

  // Подсчет статистики взвешивания
  const totalRegistrations = eventRegistrationsData?.eventRegistrationsByEvent?.length || 0;
  const weighedCount = competitionRegistrationsData?.competitionRegistrationsByEvent?.length || 0;

  const handleEndEvent = () => {
    endEventMutation({
      variables: { id: eventId },
    });
  };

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
        {/* Статистика взвешивания */}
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
            disabled={loading || generating || brackets.length > 0}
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

        {brackets.length === 0 && !loading && (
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

        {!loading && brackets.length > 0 && (
          <div className="space-y-8">
            {brackets.map((bracket: BracketItem) => (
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

        {/* Диалог подтверждения формирования сеток */}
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

        {/* Диалог подтверждения удаления сетки */}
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

        {/* Кнопка завершения соревнования */}
        <div className="mt-10 flex justify-center">
          <Button
            onClick={() => setIsEndEventDialogOpen(true)}
            disabled={endingEvent || isEventOver}
            className="w-full max-w-xl bg-[var(--main-red)] hover:bg-[var(--secondary-red)] text-white text-lg py-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isEventOver ? 'Соревнование завершено' : 'Завершить соревнование'}
          </Button>
        </div>

        {/* Диалог подтверждения завершения соревнования */}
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
