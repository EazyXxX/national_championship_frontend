"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { notify } from "@/shared/ui/notify";
import { Plus, Users, Settings, Lock, Pencil, Trash2 } from "lucide-react";
import { AdminBoardSkeleton } from "@/shared/ui/admin-board-skeleton";
import { BoardError } from "@/shared/ui/board-error";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { BackToStagesLink } from "@/features/back-to-stages";
import { StatsLink } from "@/features/stats-link";
import { canAccessEventAdmin, useMe } from "@/entities/user";
import { eventLockHeadline, eventStageLock, useEvent } from "@/entities/event";
import {
  createMat,
  deleteMat,
  updateMat,
  assignJudgeToEvent,
  removeJudgeFromEvent,
  useAllJudges,
  useEventJudges,
  useMatsByEvent,
  type MatDto,
  type JudgeDto,
  JudgeNameBadge,
  JudgeSelectChips,
  JUDGE_SELECT_MODAL_CLASS,
} from "@/entities/bracket";
import { notifyApiError } from "@/shared/api/notifyError";

type Mat = MatDto;
type Judge = JudgeDto;

export default function ManagementPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id as string;

  const { me, loading: meLoading } = useMe();
  const {
    data: eventData,
    loading: eventLoading,
    error: eventError,
    refetch: refetchEvent,
  } = useEvent(eventId);
  const {
    data: matsData,
    loading: matsLoading,
    error: matsError,
    refetch: refetchMats,
  } = useMatsByEvent(eventId);
  const {
    data: judgesData,
    loading: judgesLoading,
    error: judgesError,
  } = useAllJudges({
    enabled: Boolean(eventId),
  });
  const {
    data: eventJudgesData,
    loading: eventJudgesLoading,
    error: eventJudgesError,
    refetch: refetchEventJudges,
  } = useEventJudges(eventId);

  const [matDialogOpen, setMatDialogOpen] = useState(false);
  const [editingMat, setEditingMat] = useState<Mat | null>(null);
  const [matFormData, setMatFormData] = useState({ name: "", number: 1 });

  const [judgesEventDialogOpen, setJudgesEventDialogOpen] = useState(false);
  const [selectedEventJudges, setSelectedEventJudges] = useState<string[]>([]);

  const [matToDelete, setMatToDelete] = useState<Mat | null>(null);
  const [deletingMat, setDeletingMat] = useState(false);

  useEffect(() => {
    if (!meLoading && !eventLoading && me && eventData) {
      if (!canAccessEventAdmin(me, eventData)) {
        notify.error("Доступ запрещен. Требуются права администратора.");
        router.push(`/events/${eventId}`);
      }
    }
  }, [me, meLoading, eventData, eventLoading, router, eventId]);

  useEffect(() => {
    if (judgesEventDialogOpen && eventJudgesData) {
      setSelectedEventJudges(eventJudgesData.map((j) => j.id));
    }
  }, [judgesEventDialogOpen, eventJudgesData]);

  const handleCreateMat = async () => {
    try {
      await createMat(eventId, {
        name: matFormData.name,
        number: matFormData.number,
      });
      notify.success("Ковёр создан");
      setMatDialogOpen(false);
      setMatFormData({ name: "", number: 1 });
      await refetchMats();
    } catch (error: unknown) {
      notifyApiError(error, "Не удалось создать ковёр");
    }
  };

  const handleUpdateMat = async () => {
    if (!editingMat) return;
    try {
      await updateMat(editingMat.id, {
        name: matFormData.name,
        number: matFormData.number,
      });
      notify.success("Ковёр обновлён");
      setMatDialogOpen(false);
      setEditingMat(null);
      setMatFormData({ name: "", number: 1 });
      await refetchMats();
    } catch (error: unknown) {
      notifyApiError(error, "Не удалось обновить ковёр");
    }
  };

  const handleDeleteMat = async () => {
    if (!matToDelete) return;
    setDeletingMat(true);
    try {
      await deleteMat(matToDelete.id);
      notify.success("Ковёр удалён");
      setMatToDelete(null);
      await refetchMats();
    } catch (error: unknown) {
      notifyApiError(error, "Не удалось удалить ковёр");
    } finally {
      setDeletingMat(false);
    }
  };

  const handleEditMat = (mat: Mat) => {
    if (setupLocked) {
      notify.error(setupLockedMessage);
      return;
    }
    setEditingMat(mat);
    setMatFormData({ name: mat.name, number: mat.number });
    setMatDialogOpen(true);
  };

  const handleAssignJudgesToEvent = async () => {
    try {
      const currentEventJudges = eventJudgesData?.map((j) => j.id) || [];

      for (const judgeId of selectedEventJudges) {
        if (!currentEventJudges.includes(judgeId)) {
          await assignJudgeToEvent(eventId, judgeId);
        }
      }

      for (const judgeId of currentEventJudges) {
        if (!selectedEventJudges.includes(judgeId)) {
          await removeJudgeFromEvent(eventId, judgeId);
        }
      }

      notify.success("Судьи назначены на событие");
      setJudgesEventDialogOpen(false);
      await refetchEventJudges();
      await refetchMats();
    } catch (error: unknown) {
      notifyApiError(error, "Не удалось назначить судей на событие");
    }
  };

  if (meLoading) {
    return <AdminBoardSkeleton />;
  }

  // Ошибка события видна всем: запрос публичный, и без этой ветки упавший
  // запрос оставлял бы вечный скелетон в `!eventData` (в том числе для
  // удалённого события) вместо кнопки «Повторить».
  if (eventError) {
    return (
      <BoardError
        error={eventError}
        fallback="Не удалось загрузить событие."
        onRetry={refetchEvent}
      />
    );
  }

  if (!eventData) {
    // Запрос события ещё летит (eventLoading).
    return <AdminBoardSkeleton />;
  }

  if (!canAccessEventAdmin(me, eventData)) {
    return null;
  }

  // Ошибки админских запросов — только после проверки доступа: неавторизованному
  // не показываем 403 от ковров/судей, его тихо редиректит effect выше.
  const managementError = matsError ?? judgesError ?? eventJudgesError ?? null;

  if (matsLoading || judgesLoading || eventJudgesLoading) {
    return <AdminBoardSkeleton />;
  }

  if (managementError) {
    return (
      <BoardError
        error={managementError}
        fallback="Не удалось загрузить управление соревнованием."
        onRetry={async () => {
          await Promise.all([refetchMats(), refetchEventJudges()]);
        }}
      />
    );
  }

  const mats: Mat[] = matsData || [];
  const allJudges: Judge[] = (judgesData || []).filter((j) => j.isActive);
  const eventJudges: Judge[] = eventJudgesData || [];
  const lock = eventStageLock(eventData);
  const setupLocked = lock.setupLocked;

  /**
   * Одна причина блокировки на баннер и тосты — как на взвешивании:
   * клик при блокировке доходит до обработчика и объясняется тостом.
   */
  const setupLockedMessage = `${eventLockHeadline(lock)} — состав судей и ковры менять нельзя.`;

  const judgeFio = (judge: Judge) =>
    [judge.lastName, judge.firstName, judge.middleName]
      .filter(Boolean)
      .join(" ");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">
          Управление соревнованием
        </h1>
        <BackToStagesLink eventId={eventId} />
        <p className="mt-2 text-sm text-muted-foreground">
          Создайте ковры и назначьте судей на соревнование. Судей на конкретный
          ковёр назначайте в разделе{" "}
          <Link
            href={`/admin/${eventId}/mats`}
            className="text-[var(--main-blue)] underline-offset-2 hover:underline"
          >
            «Ковры»
          </Link>
          .
        </p>
        {setupLocked ? (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{setupLockedMessage}</span>
          </p>
        ) : null}
        <StatsLink eventId={eventId} />
      </div>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Судьи на соревновании
            </CardTitle>
            <Button
              variant="headerButtonBoth"
              className="w-full sm:w-auto"
              onClick={() => {
                if (setupLocked) {
                  notify.error(setupLockedMessage);
                  return;
                }
                setJudgesEventDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Назначить судей
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {eventJudges.length === 0 ? (
            <p className="text-muted-foreground">
              Судьи не назначены на это соревнование
            </p>
          ) : (
            <>
              {/* На телефоне — список карточек, на планшете+ — чипы */}
              <ul className="space-y-2 md:hidden">
                {eventJudges.map((judge) => (
                  <li
                    key={judge.id}
                    className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
                  >
                    <p className="min-w-0 font-medium truncate">
                      {judgeFio(judge)}
                    </p>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        title={
                          setupLocked ? "Действие недоступно" : "Убрать судью"
                        }
                        aria-label="Убрать судью"
                        onClick={async () => {
                          if (setupLocked) {
                            notify.error(setupLockedMessage);
                            return;
                          }
                          try {
                            await removeJudgeFromEvent(eventId, judge.id);
                            notify.success("Судья убран");
                            await refetchEventJudges();
                          } catch (error: unknown) {
                            notifyApiError(
                              error,
                              "Не удалось убрать судью с события",
                            );
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="hidden md:flex flex-wrap gap-3">
                {eventJudges.map((judge) => (
                  <JudgeNameBadge key={judge.id}>
                    {judgeFio(judge)}
                  </JudgeNameBadge>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Ковры
            </CardTitle>
            <Button
              variant="headerButtonBoth"
              className="w-full shrink-0 sm:w-auto"
              onClick={() => {
                if (setupLocked) {
                  notify.error(setupLockedMessage);
                  return;
                }
                setEditingMat(null);
                setMatFormData({ name: "", number: mats.length + 1 });
                setMatDialogOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Добавить ковёр
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {mats.length === 0 ? (
            <p className="text-muted-foreground">
              Ковры не созданы. Создайте хотя бы один ковёр перед формированием
              сеток.
            </p>
          ) : (
            <>
              {/* Карточки — только на телефоне: с планшета таблица
                  помещается (3 колонки), и она компактнее карточек. */}
              <ul className="space-y-3 md:hidden">
                {mats.map((mat) => (
                  <li
                    key={mat.id}
                    className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
                  >
                    <p className="min-w-0 font-medium">
                      №{mat.number} · {mat.name}
                    </p>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8"
                        title={
                          setupLocked ? "Редактирование недоступно" : "Изменить"
                        }
                        aria-label="Изменить"
                        onClick={() => handleEditMat(mat)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        title={setupLocked ? "Действие недоступно" : "Удалить"}
                        aria-label="Удалить"
                        onClick={() => {
                          if (setupLocked) {
                            notify.error(setupLockedMessage);
                            return;
                          }
                          setMatToDelete(mat);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[72px]">№</TableHead>
                      <TableHead>Название</TableHead>
                      <TableHead className="w-28 text-right">
                        Действия
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mats.map((mat) => (
                      <TableRow key={mat.id}>
                        <TableCell className="font-medium">
                          {mat.number}
                        </TableCell>
                        <TableCell>{mat.name}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="size-8"
                              title={
                                setupLocked
                                  ? "Редактирование недоступно"
                                  : "Изменить"
                              }
                              aria-label="Изменить"
                              onClick={() => handleEditMat(mat)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              title={
                                setupLocked ? "Действие недоступно" : "Удалить"
                              }
                              aria-label="Удалить"
                              onClick={() => {
                                if (setupLocked) {
                                  notify.error(setupLockedMessage);
                                  return;
                                }
                                setMatToDelete(mat);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Modal
        open={matDialogOpen}
        onOpenChange={setMatDialogOpen}
        title={editingMat ? "Редактировать ковёр" : "Добавить ковёр"}
        description={
          editingMat
            ? "Измените название или номер"
            : "Укажите название и номер"
        }
        contentClassName="sm:max-w-lg sm:gap-3"
        bodyClassName="!flex-none"
        bodyInnerClassName="!pr-0"
        divided
        footer={
          <ModalActions
            confirmLabel={editingMat ? "Сохранить" : "Добавить"}
            onCancel={() => setMatDialogOpen(false)}
            onConfirm={editingMat ? handleUpdateMat : handleCreateMat}
          />
        }
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_5.5rem]">
          <div className="space-y-1.5">
            <Label htmlFor="mat-name">Название</Label>
            <Input
              id="mat-name"
              value={matFormData.name}
              onChange={(e) =>
                setMatFormData({ ...matFormData, name: e.target.value })
              }
              placeholder="Ковёр 1"
              autoComplete="off"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mat-number">Номер</Label>
            <Input
              id="mat-number"
              type="number"
              min="1"
              value={matFormData.number}
              onChange={(e) =>
                setMatFormData({
                  ...matFormData,
                  number: parseInt(e.target.value) || 1,
                })
              }
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={judgesEventDialogOpen}
        onOpenChange={setJudgesEventDialogOpen}
        title="Назначить судей на соревнование"
        description="Выбранные судьи появятся в списке соревнования. На ковры их назначают отдельно."
        contentClassName={JUDGE_SELECT_MODAL_CLASS}
        headerClassName="max-lg:gap-1.5 max-lg:pb-3 max-lg:[&_[data-slot=dialog-title]]:text-lg"
        pinEnd
        sheetUntil="lg"
        footer={
          <ModalActions
            confirmLabel="Сохранить"
            onCancel={() => setJudgesEventDialogOpen(false)}
            onConfirm={handleAssignJudgesToEvent}
          />
        }
      >
        {allJudges.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            Нет доступных судей
          </p>
        ) : (
          <JudgeSelectChips
            judges={allJudges}
            selectedIds={selectedEventJudges}
            onToggle={(id) => {
              setSelectedEventJudges((current) =>
                current.includes(id)
                  ? current.filter((judgeId) => judgeId !== id)
                  : [...current, id],
              );
            }}
            onSelectedIdsChange={setSelectedEventJudges}
            nameOf={judgeFio}
          />
        )}
      </Modal>

      <ConfirmModal
        open={matToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deletingMat) setMatToDelete(null);
        }}
        title="Удаление ковра"
        description={
          matToDelete ? (
            <>
              Вы действительно хотите удалить ковёр «
              <span className="font-medium text-foreground">
                №{matToDelete.number} · {matToDelete.name}
              </span>
              »?
            </>
          ) : null
        }
        confirmLabel="Удалить"
        pending={deletingMat}
        variant="destructive"
        onConfirm={() => void handleDeleteMat()}
      />
    </div>
  );
}
