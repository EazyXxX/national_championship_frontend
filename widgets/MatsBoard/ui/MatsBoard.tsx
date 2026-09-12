'use client';

import { JudgeSelectChips, JUDGE_SELECT_MODAL_CLASS } from '@/entities/bracket';
import { Card, CardContent } from '@/shared/ui/card';
import { Modal, ModalActions } from '@/shared/ui/modal';
import { BackToStagesLink } from '@/features/back-to-stages';
import { StatsLink } from '@/features/stats-link';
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
        <StatsLink eventId={board.eventId} />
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
        <div
          className={
            board.canManage || board.matsWithFights.length > 1
              ? 'grid gap-3 lg:grid-cols-2'
              : 'grid w-full max-w-3xl gap-3'
          }
        >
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
        description="Состав ковра сверху. Ниже — полный список: отметьте или снимите галочку."
        contentClassName={JUDGE_SELECT_MODAL_CLASS}
        headerClassName="max-lg:gap-1.5 max-lg:pb-3 max-lg:[&_[data-slot=dialog-title]]:text-lg"
        pinEnd
        sheetUntil="lg"
        footer={
          <ModalActions
            confirmLabel="Сохранить"
            confirmPendingLabel="Сохранение..."
            pending={board.savingJudges}
            disabled={!board.matJudgesDirty}
            onCancel={() => board.setJudgesMatDialogOpen(false)}
            onConfirm={() => void board.handleAssignJudgesToMat()}
          />
        }
      >
        {board.eventJudges.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            Сначала назначьте судей на соревнование в разделе «Управление».
          </p>
        ) : (
          <JudgeSelectChips
            judges={board.eventJudges}
            selectedIds={board.selectedMatJudges}
            onToggle={board.toggleMatJudge}
            onSelectedIdsChange={board.setSelectedMatJudges}
            selectedLabel="На ковре"
            nameOf={(judge) =>
              [judge.lastName, judge.firstName, judge.middleName]
                .filter(Boolean)
                .join(' ')
            }
            otherAssignmentOf={(judge) => {
              const names = board.otherMatNamesByJudgeId.get(judge.id);
              return names?.length ? names.join(', ') : null;
            }}
          />
        )}
      </Modal>
    </div>
  );
}
