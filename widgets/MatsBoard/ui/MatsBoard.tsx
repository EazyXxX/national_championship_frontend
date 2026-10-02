"use client";

import { useState } from "react";
import { JudgeSelectChips, JUDGE_SELECT_MODAL_CLASS } from "@/entities/bracket";
import { eventLockHeadline } from "@/entities/event";
import { Lock } from "lucide-react";
import { Card, CardContent } from "@/shared/ui/card";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { BackToStagesLink } from "@/features/back-to-stages";
import { StatsLink } from "@/features/stats-link";
import { AdminBoardSkeleton } from "@/shared/ui/admin-board-skeleton";
import { BoardError } from "@/shared/ui/board-error";
import { useMatsBoard } from "../model/use-mats-board";
import { MatCard } from "./MatCard";

export default function MatsBoard() {
  const board = useMatsBoard();
  const [judgesExpanded, setJudgesExpanded] = useState(false);

  const toggleJudgesExpanded = () => setJudgesExpanded((v) => !v);

  if (board.loading) {
    return <AdminBoardSkeleton />;
  }

  if (!board.isAuth || !board.canAccess) {
    return null;
  }

  if (board.error) {
    return (
      <BoardError
        error={board.error}
        fallback="Не удалось загрузить ковры."
        onRetry={board.refetch}
      />
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {board.seesAllMats ? "Ковры" : "Мои ковры"}
        </h1>
        <BackToStagesLink eventId={board.eventId} />
        <p className="mt-2 text-sm text-muted-foreground">
          {board.seesAllMats
            ? "Назначение судей на ковры и судейство боёв"
            : "Ковры, на которые вы назначены судьёй"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Если следующий бой нельзя провести — откройте другой из очереди. Пока
          на ковре идёт бой, новый начать нельзя.
        </p>
        {board.lock.resultsLocked ? (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {eventLockHeadline(board.lock)} — изменять состав судей нельзя.
            </span>
          </p>
        ) : null}
        {board.lock.resultsLocked ? (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Бои доступны только для просмотра.</span>
          </p>
        ) : !board.lock.started ? (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Соревнование ещё не начато — вести бои нельзя.</span>
          </p>
        ) : null}
        <StatsLink eventId={board.eventId} />
      </div>

      {board.matsWithFights.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              {board.seesAllMats
                ? "Ковры ещё не созданы. Добавьте их в разделе «Управление»."
                : "Вы не назначены судьёй ни на один ковёр для этого события."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div
          className={
            board.seesAllMats || board.matsWithFights.length > 1
              ? "grid items-stretch gap-3 px-3 max-w-[1600px] mx-auto grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))]"
              : "grid w-full max-w-3xl gap-3 grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))]"
          }
        >
          {board.matsWithFights.map((mat) => (
            <MatCard
              key={mat.id}
              mat={mat}
              canManage={board.canManage}
              canOperateFight={board.canOperateFight}
              onAssignJudges={board.openMatJudgesDialog}
              onOpenFight={board.openFight}
              judgesExpanded={judgesExpanded}
              onToggleJudgesExpanded={toggleJudgesExpanded}
            />
          ))}
        </div>
      )}

      <Modal
        open={board.judgesMatDialogOpen}
        onOpenChange={board.setJudgesMatDialogOpen}
        title={`Судьи на ковре «${board.selectedMat?.name ?? ""}»`}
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
                .join(" ")
            }
            otherAssignmentOf={(judge) => {
              const names = board.otherMatNamesByJudgeId.get(judge.id);
              return names?.length ? names.join(", ") : null;
            }}
          />
        )}
      </Modal>
    </div>
  );
}
