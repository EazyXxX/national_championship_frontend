"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { notify } from "@/shared/ui/notify";
import { Plus, Users, Settings, Lock } from "lucide-react";
import { Loader } from "@/shared/ui/loader";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { BackToStagesLink } from "@/shared/ui/back-to-stages-link";
import { canAccessEventAdmin, useMe } from "@/entities/user";
import { useAsyncResource } from "@/shared/hooks/useAsyncResource";
import { useEvent } from "@/entities/event";
import {
  createMat,
  deleteMat,
  updateMat,
  assignJudgeToEvent,
  getJudges,
  getJudgesByEvent,
  removeJudgeFromEvent,
  useMatsByEvent,
  type MatDto,
  type JudgeDto,
  JudgeNameBadge,
  JudgeSelectChips,
} from "@/entities/bracket";
import { ApiError } from "@/shared/api/http";

type Mat = MatDto;
type Judge = JudgeDto;

export default function ManagementPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params?.id as string;

  const { me, loading: meLoading } = useMe();
  const { data: eventData, loading: eventLoading } = useEvent(eventId);
  const {
    data: matsData,
    loading: matsLoading,
    refetch: refetchMats,
  } = useMatsByEvent(eventId);
  const { data: judgesData, loading: judgesLoading } = useAsyncResource(
    () => getJudges(),
    [eventId],
    { enabled: Boolean(eventId) },
  );
  const {
    data: eventJudgesData,
    loading: eventJudgesLoading,
    refetch: refetchEventJudges,
  } = useAsyncResource(() => getJudgesByEvent(eventId), [eventId], {
    enabled: Boolean(eventId),
  });

  const getErrorMessage = (error: unknown) =>
    error instanceof ApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : "Неизвестная ошибка";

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
        notify.error(
          "Доступ запрещен. Требуются права администратора или создателя события.",
        );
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
      notify.error(getErrorMessage(error) || "Ошибка при создании ковра");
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
      notify.error(getErrorMessage(error) || "Ошибка при обновлении ковра");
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
      notify.error(getErrorMessage(error) || "Ошибка при удалении ковра");
    } finally {
      setDeletingMat(false);
    }
  };

  const handleEditMat = (mat: Mat) => {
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
      notify.error(getErrorMessage(error) || "Ошибка при назначении судей");
    }
  };

  if (meLoading || eventLoading || matsLoading || judgesLoading || eventJudgesLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  const mats: Mat[] = matsData || [];
  const allJudges: Judge[] = (judgesData || []).filter((j) => j.isActive);
  const eventJudges: Judge[] = eventJudgesData || [];
  const setupLocked = Boolean(eventData?.hasBrackets || eventData?.isOver);

  const judgeFio = (judge: Judge) =>
    [judge.lastName, judge.firstName, judge.middleName].filter(Boolean).join(" ");

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">Управление соревнованием</h1>
        <BackToStagesLink eventId={eventId} />
        <p className="mt-2 text-muted-foreground">
          Ковры и состав судей соревнования. Назначить судей на конкретный
          ковёр можно в{" "}
          <Link
            href={`/admin/${eventId}/mats`}
            className="text-[var(--main-blue)] underline-offset-2 hover:underline"
          >
            разделе «Судьи»
          </Link>
          .
        </p>
        {setupLocked ? (
          <p className="mt-2 flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Сетки уже сформированы — состав судей и ковры менять нельзя.
            </span>
          </p>
        ) : null}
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
              disabled={setupLocked}
              onClick={() => setJudgesEventDialogOpen(true)}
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
            <div className="flex flex-wrap gap-2">
              {eventJudges.map((judge) => (
                <JudgeNameBadge key={judge.id}>
                  {judgeFio(judge)}
                </JudgeNameBadge>
              ))}
            </div>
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
              className="w-full sm:w-auto"
              disabled={setupLocked}
              onClick={() => {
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
              Ковры не созданы. Создайте хотя бы один ковёр перед формированием сеток.
            </p>
          ) : (
            <>
              <ul className="space-y-3 md:hidden">
                {mats.map((mat) => {
                  const assignments = mat.judges ?? [];
                  return (
                    <li key={mat.id} className="rounded-lg border p-3">
                      <p className="font-medium">
                        №{mat.number} · {mat.name}
                      </p>
                      <div className="mt-2">
                        {assignments.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {assignments.map((assignment) => {
                              const name = [
                                assignment.judge.lastName,
                                assignment.judge.firstName,
                              ]
                                .filter(Boolean)
                                .join(" ");
                              if (!name) return null;
                              return (
                                <JudgeNameBadge key={assignment.judge.id}>
                                  {name}
                                </JudgeNameBadge>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-sm text-amber-700 dark:text-amber-300">
                            Не назначены
                          </span>
                        )}
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={setupLocked}
                          onClick={() => handleEditMat(mat)}
                        >
                          Изменить
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={setupLocked}
                              onClick={() => setMatToDelete(mat)}
                        >
                          Удалить
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[72px]">№</TableHead>
                      <TableHead>Название</TableHead>
                      <TableHead>Судьи</TableHead>
                      <TableHead className="text-right">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mats.map((mat) => {
                      const judgeNames = (mat.judges ?? [])
                        .map((assignment) =>
                          [assignment.judge.lastName, assignment.judge.firstName]
                            .filter(Boolean)
                            .join(" "),
                        )
                        .filter(Boolean);

                      return (
                        <TableRow key={mat.id}>
                          <TableCell className="font-medium">{mat.number}</TableCell>
                          <TableCell>{mat.name}</TableCell>
                          <TableCell>
                            {judgeNames.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {(mat.judges ?? []).map((assignment) => {
                                  const name = [
                                    assignment.judge.lastName,
                                    assignment.judge.firstName,
                                  ]
                                    .filter(Boolean)
                                    .join(" ");
                                  if (!name) return null;
                                  return (
                                    <JudgeNameBadge key={assignment.judge.id}>
                                      {name}
                                    </JudgeNameBadge>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-sm text-amber-700 dark:text-amber-300">
                                Не назначены
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={setupLocked}
                                onClick={() => handleEditMat(mat)}
                              >
                                Изменить
                              </Button>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={setupLocked}
                          onClick={() => setMatToDelete(mat)}
                              >
                                Удалить
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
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
        contentClassName="max-w-sm"
        footer={
          <ModalActions
            confirmLabel={editingMat ? "Сохранить" : "Добавить"}
            onCancel={() => setMatDialogOpen(false)}
            onConfirm={editingMat ? handleUpdateMat : handleCreateMat}
          />
        }
      >
        <div className="grid gap-4 py-2 sm:grid-cols-[1fr_7rem]">
          <div className="space-y-1.5">
            <Label htmlFor="mat-name">Название</Label>
            <Input
              id="mat-name"
              value={matFormData.name}
              onChange={(e) =>
                setMatFormData({ ...matFormData, name: e.target.value })
              }
              placeholder="Ковёр 1"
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
        contentClassName="max-w-md"
        footer={
          <ModalActions
            confirmLabel="Сохранить"
            onCancel={() => setJudgesEventDialogOpen(false)}
            onConfirm={handleAssignJudgesToEvent}
          />
        }
      >
        <div className="max-h-[360px] overflow-y-auto py-1">
          {allJudges.length === 0 ? (
            <p className="text-sm text-muted-foreground">Нет доступных судей</p>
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
              nameOf={judgeFio}
            />
          )}
        </div>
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
        confirmPendingLabel="Удаление..."
        pending={deletingMat}
        variant="destructive"
        onConfirm={() => void handleDeleteMat()}
      />
    </div>
  );
}
