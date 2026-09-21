"use client";

import {
  BadgeCheck,
  FileWarning,
  Lock,
  Trash2,
  Undo2,
  UserPlus,
} from "lucide-react";
import { eventLockHeadline } from "@/entities/event";
import { Button } from "@/shared/ui/button";
import { SearchInput } from "@/shared/ui/search-input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Loader } from "@/shared/ui/loader";
import { AdminBoardSkeleton } from "@/shared/ui/admin-board-skeleton";
import { BoardError } from "@/shared/ui/board-error";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { Modal } from "@/shared/ui/modal";
import { BackToStagesLink } from "@/features/back-to-stages";
import { StatsLink } from "@/features/stats-link";
import { AthleteFormFields } from "./athlete-form-fields";
import { FoundCategoryCard } from "./found-category-card";
import { QuickReweighFields } from "./quick-reweigh-fields";
import { AllRegistrationsTable, WeighedTable } from "./registrations-tables";
import { useWeighingBoard } from "../model/use-weighing-board";

/** Единая высота мобильных шитов взвешивания — чтобы не прыгала при смене режима. */
const SHEET_HEIGHT_CLASS = "max-sm:!h-[90svh] max-sm:!max-h-[90svh]";
/** Плавный выезд шита снизу на телефоне поверх базового fade. */
const SHEET_OPEN_ANIMATION_CLASS =
  "max-sm:data-[state=open]:slide-in-from-bottom-8";

/** Экран взвешивания спортсменов. Только презентация — логика в модели. */
export default function WeighingBoard() {
  const m = useWeighingBoard();

  if (m.meLoading) {
    return <AdminBoardSkeleton />;
  }

  if (!m.canAccess) {
    return null;
  }

  if (m.error) {
    return (
      <BoardError
        error={m.error}
        fallback="Не удалось загрузить данные взвешивания."
        onRetry={m.refetch}
      />
    );
  }

  return (
    <div className="w-full">
      <h1 className="text-2xl font-bold sm:text-3xl">
        Взвешивание спортсменов
      </h1>
      <BackToStagesLink eventId={m.eventId} />
      <p className="mt-2 max-w-5xl text-sm text-muted-foreground">
        Нажмите на спортсмена в списке «Ожидают взвешивания», заполните вес и
        определите категорию. Спортсмена, не зарегистрированного заранее, можно
        добавить вручную. Пока сетки не сформированы, данные можно менять.
      </p>
      <StatsLink eventId={m.eventId} className="mb-6" />

      {m.formLocked ? (
        <p className="mb-4 flex max-w-5xl items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{m.weighingLockedMessage}</span>
        </p>
      ) : null}

      <div className="mb-6 flex max-w-5xl flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {m.allWeighed ? (
            m.totalEventRegistrations === 0 ? (
              <>
                Взвешены все спортсмены — все добавлены на месте:{" "}
                {m.totalOnsite}
              </>
            ) : m.totalOnsite > 0 ? (
              <>
                Все зарегистрированные на событие взвешены · всего спортсменов{" "}
                {m.totalAthletes} (из них добавлено на месте: {m.totalOnsite})
              </>
            ) : (
              <>
                Все спортсмены взвешены ({m.totalWeighed} из{" "}
                {m.totalEventRegistrations})
              </>
            )
          ) : (
            <>
              Взвешено {m.totalWeighed} из {m.totalAthletes}
              {m.totalOnsite > 0
                ? ` (добавлено на месте: ${m.totalOnsite})`
                : ""}
              {m.weighingConfirmed ? " · подтверждено вручную" : ""}
            </>
          )}
        </p>
        {m.weighingConfirmed ? (
          <Button
            type="button"
            variant="sameOutline"
            size="sm"
            onClick={() => m.setIsRevokeWeighingOpen(true)}
            disabled={m.setupLocked}
            title={m.setupLocked ? eventLockHeadline(m.stageLock) : undefined}
            className="w-full border-amber-500/40 text-amber-700 hover:bg-amber-500/10 sm:w-auto dark:text-amber-300"
          >
            <Undo2 className="mr-1.5 h-4 w-4" />
            Отменить подтверждение
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={() => m.setIsConfirmWeighingOpen(true)}
            disabled={m.allWeighed || m.setupLocked}
            className="w-full bg-emerald-600 text-white hover:bg-emerald-700 sm:w-auto"
            title={
              m.setupLocked
                ? eventLockHeadline(m.stageLock)
                : m.allWeighed
                  ? "Все спортсмены уже взвешены"
                  : undefined
            }
          >
            <BadgeCheck className="mr-1.5 h-4 w-4" />
            Подтвердить взвешивание
          </Button>
        )}
      </div>

      <div className="hidden sm:block">
        <Card className="w-full max-w-5xl">
          <CardHeader>
            <CardTitle>Данные спортсмена</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <AthleteFormFields
              idPrefix=""
              data={m.formData}
              errors={m.validationErrors}
              onChange={m.updateForm}
              disabled={m.formLocked}
            />

            <Button
              onClick={m.handleFindCategory}
              disabled={m.findingCategory || m.formLocked || !m.formData.weight}
              className="w-full bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
            >
              {m.findingCategory
                ? "Поиск категории..."
                : "Определить весовую категорию"}
            </Button>

            {m.foundCategory && (
              <FoundCategoryCard category={m.foundCategory} />
            )}

            <Button
              onClick={m.handleSubmit}
              disabled={
                !m.foundCategory || m.creatingParticipant || m.formLocked
              }
              className="w-full mt-4"
              variant="default"
            >
              {m.creatingParticipant
                ? "Регистрация..."
                : "Зарегистрировать спортсмена"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-8 w-full max-w-5xl">
        <CardHeader>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-lg sm:text-xl">
                Ожидают взвешивания
              </CardTitle>
              {m.filteredRegistrationsCount > 0 && (
                <span className="text-sm text-gray-500">
                  {m.filteredAllRegistrationsCount}
                </span>
              )}
            </div>
            {!m.formLocked && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full sm:hidden"
                onClick={m.openManualCreate}
              >
                <UserPlus className="h-4 w-4" />
                Добавить вручную
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {m.eventRegistrationsLoading ? (
            <div className="flex justify-center py-4">
              <Loader size="md" label="Загрузка..." />
            </div>
          ) : m.displayedAllRegistrations.length > 0 ||
            m.filteredAllRegistrationsCount > 0 ? (
            <>
              <SearchInput
                wrapperClassName="mb-4"
                placeholder="Поиск по имени, email..."
                value={m.allRegistrationsSearchQuery}
                onChange={(e) =>
                  m.setAllRegistrationsSearchQuery(e.target.value)
                }
              />

              <AllRegistrationsTable
                registrations={m.displayedAllRegistrations}
                idDocStatus={m.idDocStatus}
                scrollRef={m.pendingListScrollRef}
                onSelect={m.handleSelectRegisteredUser}
                searchQuery={m.allRegistrationsSearchQuery}
              />
            </>
          ) : (
            <p className="text-center text-gray-500 py-4">
              Все зарегистрированные на событие спортсмены взвешены. Спортсмена,
              не зарегистрированного заранее, можно добавить вручную.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="mt-8 w-full max-w-5xl">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-lg sm:text-xl">
              Взвешенные спортсмены
            </CardTitle>
            {m.filteredRegistrationsCount > 0 && (
              <span className="text-sm text-gray-500">
                {m.filteredRegistrationsCount}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {m.registrationsLoading ? (
            <div className="flex justify-center py-4">
              <Loader size="md" label="Загрузка..." />
            </div>
          ) : m.filteredRegistrationsCount > 0 ? (
            <>
              <SearchInput
                wrapperClassName="mb-4"
                placeholder="Поиск по имени..."
                value={m.searchQuery}
                onChange={(e) => m.setSearchQuery(e.target.value)}
              />

              <WeighedTable
                registrations={m.displayedRegistrations}
                scrollRef={m.weighedListScrollRef}
                onEdit={m.handleEdit}
                onQuickEdit={m.handleQuickEdit}
                editDisabled={m.formLocked}
                searchQuery={m.searchQuery}
              />
            </>
          ) : (
            <p className="text-center text-gray-500 py-4">
              Пока нет взвешенных спортсменов
            </p>
          )}
        </CardContent>
      </Card>

      <Modal
        open={!!m.quickEditRegistration || !!m.editingRegistration}
        onOpenChange={(open) => {
          if (!open) {
            m.resetEditState();
            m.closeQuickEdit();
          }
        }}
        title={
          <span className="text-2xl font-semibold tracking-tight">
            {m.editingRegistration
              ? "Редактирование данных спортсмена"
              : "Быстрое перевзвешивание"}
          </span>
        }
        description={
          m.editingRegistration
            ? "Измените данные спортсмена и переопределите весовую категорию при необходимости"
            : "Измените вес или дисциплину — категория переопределится"
        }
        contentClassName={`max-w-[calc(100%-2rem)] sm:max-w-5xl sm:max-h-none! ${SHEET_OPEN_ANIMATION_CLASS}`}
        sheetHeightClassName={SHEET_HEIGHT_CLASS}
        footer={
          m.editingRegistration ? (
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="destructive"
                onClick={() => m.setShowDeleteConfirm(true)}
                disabled={m.formLocked || m.deletingRegistration}
                className="w-full sm:w-auto"
              >
                <Trash2 className="h-4 w-4" />
                {m.deletingRegistration ? "Удаление..." : "Удалить"}
              </Button>
              <Button
                onClick={m.handleFindEditCategory}
                disabled={
                  m.formLocked ||
                  m.findingEditCategory ||
                  !m.isEditCategoryInputDirty
                }
                className="w-full sm:w-auto bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
              >
                {m.findingEditCategory
                  ? "Поиск категории..."
                  : "Определить весовую категорию"}
              </Button>
              <Button
                onClick={m.handleSaveEdit}
                disabled={
                  m.formLocked || !m.editFoundCategory || !m.isEditDirty
                }
                className="w-full sm:w-auto"
              >
                Сохранить
              </Button>
            </div>
          ) : (
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="ghost"
                onClick={m.handleFullEditFromQuick}
                disabled={m.formLocked}
                className="w-full sm:w-auto"
              >
                Все данные
              </Button>
              <Button
                onClick={m.handleQuickFindCategory}
                disabled={
                  m.findingQuickCategory ||
                  m.formLocked ||
                  !m.isQuickEditWeightDirty
                }
                className="w-full sm:w-auto bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
              >
                {m.findingQuickCategory
                  ? "Поиск категории..."
                  : "Определить весовую категорию"}
              </Button>
              <Button
                onClick={m.handleQuickSave}
                disabled={
                  m.formLocked ||
                  !m.quickEditCategory ||
                  !m.isQuickEditWeightDirty
                }
                className="w-full sm:w-auto"
              >
                Сохранить
              </Button>
            </div>
          )
        }
      >
        {m.editingRegistration ? (
          <div className="space-y-4 py-4">
            <AthleteFormFields
              idPrefix="edit"
              data={m.editFormData}
              errors={m.editErrors}
              onChange={m.updateEditForm}
              disabled={m.formLocked}
            />

            {m.editFoundCategory && (
              <FoundCategoryCard category={m.editFoundCategory} />
            )}
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <QuickReweighFields
              weight={m.quickEditWeight}
              weightError={m.quickEditWeightError}
              disciplineName={m.quickEditDisciplineName}
              disabled={m.formLocked}
              onWeightChange={m.updateQuickEditWeight}
              onDisciplineChange={m.updateQuickEditDiscipline}
            />

            {m.quickEditCategory && (
              <FoundCategoryCard category={m.quickEditCategory} />
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={m.createSheet !== null}
        onOpenChange={(open) => {
          if (!open) m.closeCreateSheet();
        }}
        title={
          <span className="text-2xl font-semibold tracking-tight">
            {m.createSheet?.mode === "manual"
              ? "Добавление спортсмена"
              : "Взвешивание спортсмена"}
          </span>
        }
        description={
          m.createSheet?.mode === "manual"
            ? "Заполните данные спортсмена и определите весовую категорию"
            : "Проверьте данные, укажите вес и определите весовую категорию"
        }
        contentClassName={`sm:max-w-2xl ${SHEET_OPEN_ANIMATION_CLASS}`}
        sheetHeightClassName={SHEET_HEIGHT_CLASS}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              onClick={m.handleFindCategory}
              disabled={m.findingCategory || m.formLocked || !m.formData.weight}
              className="w-full sm:w-auto bg-[var(--main-blue)] text-white hover:bg-[var(--secondary-blue)] dark:text-white"
            >
              {m.findingCategory
                ? "Поиск категории..."
                : "Определить весовую категорию"}
            </Button>
            <Button
              onClick={m.handleSubmit}
              disabled={
                !m.foundCategory || m.creatingParticipant || m.formLocked
              }
              className="w-full sm:w-auto"
            >
              {m.creatingParticipant
                ? "Регистрация..."
                : "Зарегистрировать спортсмена"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-4">
          <AthleteFormFields
            key={
              m.createSheet?.mode === "pending"
                ? m.createSheet.pendingId
                : "manual"
            }
            idPrefix="sheet"
            data={m.formData}
            errors={m.validationErrors}
            onChange={m.updateForm}
            disabled={m.formLocked}
          />

          {m.foundCategory && <FoundCategoryCard category={m.foundCategory} />}

          {m.createSheet?.mode === "pending" && (
            <p className="text-xs text-muted-foreground">
              После регистрации автоматически откроется следующий спортсмен из
              очереди.
            </p>
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={m.showDeleteConfirm}
        onOpenChange={m.setShowDeleteConfirm}
        title="Подтверждение удаления"
        confirmLabel="Удалить"
        pending={m.deletingRegistration}
        variant="destructive"
        onConfirm={() => void m.handleDeleteRegistration()}
      >
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            Вы уверены, что хотите удалить запись о взвешивании для спортсмена{" "}
            <strong className="font-semibold text-foreground">
              {m.editingRegistration?.participant.lastName}{" "}
              {m.editingRegistration?.participant.firstName}
              {m.editingRegistration?.participant.middleName &&
                ` ${m.editingRegistration.participant.middleName}`}
            </strong>
            ?
          </p>
          <p>
            Если этот спортсмен был зарегистрирован на событие, он снова
            появится в списке зарегистрированных спортсменов.
          </p>
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={!!m.blockedByDoc}
        onOpenChange={(open) => {
          if (!open) m.setBlockedByDoc(null);
        }}
        title="Документ не загружен"
        cancelLabel="Отмена"
        confirmLabel="Продолжить"
        onConfirm={m.handleProceedWithoutDoc}
        onCancel={() => m.setBlockedByDoc(null)}
      >
        <div className="flex flex-col items-start gap-2 text-sm leading-relaxed">
          <div className="flex items-start gap-2">
            <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <p>
              У спортсмена{" "}
              <span className="font-bold text-foreground">
                {m.blockedByDoc?.user.name || "Без имени"}
              </span>{" "}
              не загружен документ. Попросите загрузить его в личном кабинете.
            </p>
          </div>
          <p className="text-muted-foreground">
            Если продолжить, откроется форма с данными спортсмена, и вы сможете
            провести взвешивание.
          </p>
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={m.isConfirmWeighingOpen}
        onOpenChange={m.setIsConfirmWeighingOpen}
        title="Подтверждение взвешивания"
        confirmLabel="Подтвердить"
        onConfirm={m.handleConfirmWeighing}
      >
        <p className="text-sm text-muted-foreground">
          В сетки попадут только взвешенные спортсмены (
          <strong className="font-semibold text-foreground">
            {m.totalWeighed} из {m.totalAthletes}
          </strong>
          ). Подтверждение можно отменить здесь же на странице взвешивания, пока
          сетки не сформированы.
        </p>
      </ConfirmModal>

      <ConfirmModal
        open={m.isRevokeWeighingOpen}
        onOpenChange={m.setIsRevokeWeighingOpen}
        title="Отменить подтверждение взвешивания?"
        description="Формирование сеток снова станет недоступным, пока все спортсмены не будут взвешены или подтверждение не будет выставлено заново."
        confirmLabel="Отменить подтверждение"
        onConfirm={m.handleRevokeWeighing}
        variant="destructive"
      />
    </div>
  );
}
