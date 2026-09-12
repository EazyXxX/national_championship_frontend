"use client";

import { BadgeCheck, FileWarning, Lock, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { SearchInput } from "@/shared/ui/search-input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Loader } from "@/shared/ui/loader";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { Modal } from "@/shared/ui/modal";
import { BackToStagesLink } from "@/features/back-to-stages";
import { StatsLink } from "@/features/stats-link";
import { AthleteFormFields } from "./athlete-form-fields";
import { FoundCategoryCard } from "./found-category-card";
import { AllRegistrationsTable, WeighedTable } from "./registrations-tables";
import { useWeighingBoard } from "../model/use-weighing-board";

/** Экран взвешивания спортсменов. Только презентация — логика в модели. */
export default function WeighingBoard() {
  const m = useWeighingBoard();

  if (m.meLoading || !m.canAccess) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  return (
    <div className="w-full">
      <h1 className="text-2xl font-bold sm:text-3xl">Взвешивание спортсменов</h1>
      <BackToStagesLink eventId={m.eventId} />
      <p className="mt-2 max-w-5xl text-sm text-muted-foreground">
        Нажмите на спортсмена в списке «Зарегистрированные», заполните вес и
        определите категорию. Пока сетки не сформированы, данные можно менять.
      </p>
      <StatsLink eventId={m.eventId} className="mb-6" />

      {m.setupLocked ? (
        <p className="mb-4 flex max-w-5xl items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Сетки уже сформированы — добавлять и менять результаты взвешивания
            нельзя.
          </span>
        </p>
      ) : m.weighingConfirmed ? (
        <p className="mb-4 flex max-w-5xl items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Взвешивание подтверждено — форма заблокирована. Чтобы добавить или
            изменить данные, отмените подтверждение.
          </span>
        </p>
      ) : null}

      <div className="mb-6 flex max-w-5xl flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {m.allWeighed ? (
            m.totalWeighed > m.totalEventRegistrations ? (
              <>
                Все зарегистрированные на событие взвешены · всего взвешено{" "}
                {m.totalWeighed} (на событии {m.totalEventRegistrations})
              </>
            ) : (
              <>
                Все спортсмены взвешены ({m.totalWeighed} из{" "}
                {m.totalEventRegistrations})
              </>
            )
          ) : (
            <>
              Взвешено {m.totalWeighed} из {m.totalEventRegistrations}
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
                ? "Сетки уже сформированы"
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
            disabled={m.findingCategory || m.formLocked}
            className="w-full"
          >
            {m.findingCategory ? "Поиск категории..." : "Определить весовую категорию"}
          </Button>

          {m.foundCategory && <FoundCategoryCard category={m.foundCategory} />}

          <Button
            onClick={m.handleSubmit}
            disabled={!m.foundCategory || m.creatingParticipant || m.formLocked}
            className="w-full mt-4"
            variant="default"
          >
            {m.creatingParticipant ? "Регистрация..." : "Зарегистрировать спортсмена"}
          </Button>
        </CardContent>
      </Card>

      <Card className="mt-8 w-full max-w-5xl">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-lg sm:text-xl">
              Зарегистрированные спортсмены
            </CardTitle>
            {m.displayedAllRegistrations.length > 0 && (
              <span className="text-sm text-gray-500">
                {m.filteredAllRegistrationsCount} из {m.totalEventRegistrations}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {m.eventRegistrationsLoading ? (
            <div className="flex justify-center py-4">
              <Loader size="md" label="Загрузка..." />
            </div>
          ) : m.displayedAllRegistrations.length > 0 || m.filteredAllRegistrationsCount > 0 ? (
            <>
              <SearchInput
                wrapperClassName="mb-4"
                placeholder="Поиск по имени, email..."
                value={m.allRegistrationsSearchQuery}
                onChange={(e) => m.setAllRegistrationsSearchQuery(e.target.value)}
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
              Все зарегистрированные, не прошедшие взвешивание спортсмены будут отображаться здесь.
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
                {m.filteredRegistrationsCount} из {m.totalWeighed}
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
                editDisabled={m.formLocked}
                searchQuery={m.searchQuery}
              />
            </>
          ) : (
            <p className="text-center text-gray-500 py-4">Пока нет взвешенных спортсменов</p>
          )}
        </CardContent>
      </Card>

      <Modal
        open={!!m.editingRegistration}
        onOpenChange={(open) => {
          if (!open) m.resetEditState();
        }}
        title={
          <span className="text-2xl font-semibold tracking-tight">
            Редактирование данных спортсмена
          </span>
        }
        description="Измените данные спортсмена и переопределите весовую категорию при необходимости"
        contentClassName="max-w-[calc(100%-2rem)] sm:max-w-5xl sm:max-h-none!"
        footer={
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
              onClick={m.handleSaveEdit}
              disabled={
                m.formLocked ||
                !m.editFoundCategory ||
                !m.isEditDirty ||
                m.updatingParticipant
              }
              className="w-full sm:w-auto"
            >
              {m.updatingParticipant ? "Сохранение..." : "Сохранить"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-4">
          <AthleteFormFields
            idPrefix="edit"
            data={m.editFormData}
            errors={m.editErrors}
            onChange={m.updateEditForm}
            disabled={m.formLocked}
          />

          <Button
            onClick={m.handleFindEditCategory}
            disabled={m.formLocked || m.findingEditCategory || !m.isEditDirty}
            className="w-full"
          >
            {m.findingEditCategory ? "Поиск категории..." : "Определить весовую категорию"}
          </Button>

          {m.editFoundCategory && <FoundCategoryCard category={m.editFoundCategory} />}
        </div>
      </Modal>

      <ConfirmModal
        open={m.showDeleteConfirm}
        onOpenChange={m.setShowDeleteConfirm}
        title="Подтверждение удаления"
        confirmLabel="Удалить"
        confirmPendingLabel="Удаление..."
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
        onConfirm={() => {
          if (m.blockedByDoc) m.fillFormFromRegistration(m.blockedByDoc);
          m.setBlockedByDoc(null);
        }}
        onCancel={() => m.setBlockedByDoc(null)}
      >
        <div className="flex items-start gap-2 text-sm leading-relaxed">
          <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            У спортсмена{" "}
            <span className="font-bold text-foreground">
              {m.blockedByDoc?.user.name || "Без имени"}
            </span>{" "}
            не загружен документ. Попросите загрузить его в личном кабинете.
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
            {m.totalWeighed} из {m.totalEventRegistrations}
          </strong>
          ). Подтверждение можно отменить здесь же на странице взвешивания,
          пока сетки не сформированы.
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
