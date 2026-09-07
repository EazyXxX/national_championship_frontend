'use client';

import { JudgeSelectChips } from '@/entities/bracket';
import { Card, CardContent } from '@/shared/ui/card';
import { Modal, ModalActions } from '@/shared/ui/modal';
import { BackToStagesLink } from '@/shared/ui/back-to-stages-link';
import { Loader } from '@/shared/ui/loader';
import { useMatsBoard } from '../model/use-mats-board';
import { MatCard } from './MatCard';

export default function MatsBoard() {
  const board = useMatsBoard();

  if (board.loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  if (!board.isAuth || !board.canAccess) {
    return null;
  }

  if (board.error) {
    return (
      <div className="rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-200">
        <p>Ошибка при загрузке ковров: {board.error.message}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {board.canManage ? 'Ковры' : 'Мои ковры'}
        </h1>
        <BackToStagesLink eventId={board.eventId} />
        <p className="mt-2 text-sm text-muted-foreground">
          {board.canManage
            ? 'Назначение судей на ковры и судейство боёв'
            : 'Ковры, на которые вы назначены судьёй'}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Если следующий бой нельзя провести — откройте другой из очереди.
          Пока на ковре идёт бой, новый начать нельзя.
        </p>
      </div>

      {board.matsWithFights.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              {board.canManage
                ? 'Ковры ещё не созданы. Добавьте их в разделе «Управление».'
                : 'Вы не назначены судьёй ни на один ковёр для этого события.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {board.matsWithFights.map((mat) => (
            <MatCard
              key={mat.id}
              mat={mat}
              canManage={board.canManage}
              onAssignJudges={board.openMatJudgesDialog}
              onOpenFight={board.openFight}
            />
          ))}
        </div>
      )}

      <Modal
        open={board.judgesMatDialogOpen}
        onOpenChange={board.setJudgesMatDialogOpen}
        title={`Судьи на ковре «${board.selectedMat?.name ?? ''}»`}
        description="Выбранные судьи выделены цветом. Нажмите ещё раз, чтобы убрать."
        contentClassName="max-w-md"
        footer={
          <ModalActions
            confirmLabel="Сохранить"
            confirmPendingLabel="Сохранение..."
            pending={board.savingJudges}
            onCancel={() => board.setJudgesMatDialogOpen(false)}
            onConfirm={() => void board.handleAssignJudgesToMat()}
          />
        }
      >
        <div className="max-h-[360px] overflow-y-auto py-1">
          {board.eventJudges.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Сначала назначьте судей на соревнование в разделе «Управление».
            </p>
          ) : (
            <JudgeSelectChips
              judges={board.eventJudges}
              selectedIds={board.selectedMatJudges}
              onToggle={board.toggleMatJudge}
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
