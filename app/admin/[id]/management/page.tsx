"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation } from "@apollo/client";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { toast } from "sonner";
import { Plus, Edit, Trash2, Users, Settings } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Checkbox } from "@/shared/ui/checkbox";
import { useMe } from "@/shared/hooks/useMe";
import { GET_MATS_BY_EVENT, GET_JUDGES, GET_JUDGES_BY_EVENT } from "@/entities/bracket/model/queries";
import {
  CREATE_MAT,
  UPDATE_MAT,
  DELETE_MAT,
  ASSIGN_JUDGE_TO_EVENT,
  REMOVE_JUDGE_FROM_EVENT,
  ASSIGN_JUDGE_TO_MAT,
  REMOVE_JUDGE_FROM_MAT,
} from "@/entities/bracket/model/mutations";

type Mat = {
  id: string;
  name: string;
  number: number;
  judges: Array<{
    id: string;
    judge: {
      id: string;
      firstName: string;
      lastName: string;
      middleName?: string | null;
    };
    role?: string | null;
  }>;
};

type Judge = {
  id: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive: boolean;
};

export default function ManagementPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;

  const { data: meData, loading: meLoading } = useMe();
  const { data: matsData, loading: matsLoading, refetch: refetchMats } = useQuery(GET_MATS_BY_EVENT, {
    variables: { eventId },
    skip: !eventId,
  });
  const { data: judgesData, loading: judgesLoading, refetch: refetchJudges } = useQuery(GET_JUDGES, {
    skip: !eventId,
  });
  const { data: eventJudgesData, loading: eventJudgesLoading, refetch: refetchEventJudges } = useQuery(
    GET_JUDGES_BY_EVENT,
    {
      variables: { eventId },
      skip: !eventId,
    }
  );

  const [createMat] = useMutation(CREATE_MAT);
  const [updateMat] = useMutation(UPDATE_MAT);
  const [deleteMat] = useMutation(DELETE_MAT);
  const [assignJudgeToEvent] = useMutation(ASSIGN_JUDGE_TO_EVENT);
  const [removeJudgeFromEvent] = useMutation(REMOVE_JUDGE_FROM_EVENT);
  const [assignJudgeToMat] = useMutation(ASSIGN_JUDGE_TO_MAT);
  const [removeJudgeFromMat] = useMutation(REMOVE_JUDGE_FROM_MAT);

  // Состояния для модалок
  const [matDialogOpen, setMatDialogOpen] = useState(false);
  const [editingMat, setEditingMat] = useState<Mat | null>(null);
  const [matFormData, setMatFormData] = useState({ name: "", number: 1 });

  const [judgesEventDialogOpen, setJudgesEventDialogOpen] = useState(false);
  const [selectedEventJudges, setSelectedEventJudges] = useState<string[]>([]);

  const [judgesMatDialogOpen, setJudgesMatDialogOpen] = useState(false);
  const [selectedMat, setSelectedMat] = useState<Mat | null>(null);
  const [selectedMatJudges, setSelectedMatJudges] = useState<string[]>([]);

  // Проверка прав доступа
  useEffect(() => {
    if (!meLoading && meData?.me) {
      const user = meData.me;
      if (!user.isAdmin && !user.isSuperAdmin) {
        toast.error("Доступ запрещен. Требуются права администратора.");
        router.push(`/events/${eventId}`);
      }
    }
  }, [meData, meLoading, router, eventId]);

  // Инициализация выбранных судей для события
  useEffect(() => {
    if (judgesEventDialogOpen && eventJudgesData?.judgesByEvent) {
      setSelectedEventJudges(eventJudgesData.judgesByEvent.map((j: Judge) => j.id));
    }
  }, [judgesEventDialogOpen, eventJudgesData]);

  // Инициализация выбранных судей для ковра
  useEffect(() => {
    if (judgesMatDialogOpen && selectedMat) {
      setSelectedMatJudges(selectedMat.judges.map((j) => j.judge.id));
    }
  }, [judgesMatDialogOpen, selectedMat]);

  const handleCreateMat = async () => {
    try {
      await createMat({
        variables: {
          eventId,
          name: matFormData.name,
          number: matFormData.number,
        },
      });
      toast.success("Ковёр успешно создан");
      setMatDialogOpen(false);
      setMatFormData({ name: "", number: 1 });
      refetchMats();
    } catch (error: any) {
      toast.error(error.message || "Ошибка при создании ковра");
    }
  };

  const handleUpdateMat = async () => {
    if (!editingMat) return;
    try {
      await updateMat({
        variables: {
          id: editingMat.id,
          name: matFormData.name,
          number: matFormData.number,
        },
      });
      toast.success("Ковёр успешно обновлён");
      setMatDialogOpen(false);
      setEditingMat(null);
      setMatFormData({ name: "", number: 1 });
      refetchMats();
    } catch (error: any) {
      toast.error(error.message || "Ошибка при обновлении ковра");
    }
  };

  const handleDeleteMat = async (matId: string) => {
    if (!confirm("Вы уверены, что хотите удалить этот ковёр?")) return;
    try {
      await deleteMat({ variables: { id: matId } });
      toast.success("Ковёр успешно удалён");
      refetchMats();
    } catch (error: any) {
      toast.error(error.message || "Ошибка при удалении ковра");
    }
  };

  const handleEditMat = (mat: Mat) => {
    setEditingMat(mat);
    setMatFormData({ name: mat.name, number: mat.number });
    setMatDialogOpen(true);
  };

  const handleAssignJudgesToEvent = async () => {
    try {
      const currentEventJudges = eventJudgesData?.judgesByEvent?.map((j: Judge) => j.id) || [];
      
      // Добавляем новых
      for (const judgeId of selectedEventJudges) {
        if (!currentEventJudges.includes(judgeId)) {
          await assignJudgeToEvent({
            variables: { eventId, judgeId },
          });
        }
      }

      // Удаляем убранных
      for (const judgeId of currentEventJudges) {
        if (!selectedEventJudges.includes(judgeId)) {
          await removeJudgeFromEvent({
            variables: { eventId, judgeId },
          });
        }
      }

      toast.success("Судьи успешно назначены на событие");
      setJudgesEventDialogOpen(false);
      refetchEventJudges();
      refetchMats(); // Обновляем ковры, так как там отображаются судьи
    } catch (error: any) {
      toast.error(error.message || "Ошибка при назначении судей");
    }
  };

  const handleAssignJudgesToMat = async () => {
    if (!selectedMat) return;
    try {
      const currentMatJudges = selectedMat.judges.map((j) => j.judge.id);

      // Добавляем новых
      for (const judgeId of selectedMatJudges) {
        if (!currentMatJudges.includes(judgeId)) {
          await assignJudgeToMat({
            variables: { matId: selectedMat.id, judgeId },
          });
        }
      }

      // Удаляем убранных
      for (const judgeId of currentMatJudges) {
        if (!selectedMatJudges.includes(judgeId)) {
          await removeJudgeFromMat({
            variables: { matId: selectedMat.id, judgeId },
          });
        }
      }

      toast.success("Судьи успешно назначены на ковёр");
      setJudgesMatDialogOpen(false);
      setSelectedMat(null);
      refetchMats();
    } catch (error: any) {
      toast.error(error.message || "Ошибка при назначении судей");
    }
  };

  const openMatJudgesDialog = (mat: Mat) => {
    setSelectedMat(mat);
    setSelectedMatJudges(mat.judges.map((j) => j.judge.id));
    setJudgesMatDialogOpen(true);
  };

  if (meLoading || matsLoading || judgesLoading || eventJudgesLoading) {
    return (
      <div className="p-8">
        <p>Загрузка...</p>
      </div>
    );
  }

  const mats: Mat[] = matsData?.matsByEvent || [];
  const allJudges: Judge[] = judgesData?.judges?.filter((j: Judge) => j.isActive) || [];
  const eventJudges: Judge[] = eventJudgesData?.judgesByEvent || [];

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Управление соревнованием</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Назначение судей на соревнование, управление коврами и назначение судей на ковры
        </p>
      </div>

      {/* Секция назначения судей на событие */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Судьи на соревновании
            </CardTitle>
            <Button onClick={() => setJudgesEventDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Назначить судей
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {eventJudges.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">
              Судьи не назначены на это соревнование
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {eventJudges.map((judge: Judge) => (
                <div
                  key={judge.id}
                  className="px-3 py-1 bg-blue-100 dark:bg-blue-900 rounded-full text-sm"
                >
                  {judge.lastName} {judge.firstName} {judge.middleName || ""}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Секция управления коврами */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Ковры
            </CardTitle>
            <Button onClick={() => {
              setEditingMat(null);
              setMatFormData({ name: "", number: mats.length + 1 });
              setMatDialogOpen(true);
            }}>
              <Plus className="h-4 w-4 mr-2" />
              Добавить ковёр
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {mats.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">
              Ковры не созданы. Создайте хотя бы один ковёр перед формированием сеток.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Номер</TableHead>
                  <TableHead>Название</TableHead>
                  <TableHead>Судьи</TableHead>
                  <TableHead>Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mats.map((mat) => (
                  <TableRow key={mat.id}>
                    <TableCell>{mat.number}</TableCell>
                    <TableCell>{mat.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {mat.judges.length} судей
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openMatJudgesDialog(mat)}
                        >
                          <Users className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditMat(mat)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteMat(mat.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Модалка создания/редактирования ковра */}
      <Dialog open={matDialogOpen} onOpenChange={setMatDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingMat ? "Редактировать ковёр" : "Создать ковёр"}
            </DialogTitle>
            <DialogDescription>
              {editingMat
                ? "Измените данные ковра"
                : "Создайте новый ковёр для соревнования"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="mat-name">Название ковра</Label>
              <Input
                id="mat-name"
                value={matFormData.name}
                onChange={(e) =>
                  setMatFormData({ ...matFormData, name: e.target.value })
                }
                placeholder="Например: Ковёр 1"
              />
            </div>
            <div>
              <Label htmlFor="mat-number">Номер ковра</Label>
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setMatDialogOpen(false)}>
              Отмена
            </Button>
            <Button onClick={editingMat ? handleUpdateMat : handleCreateMat}>
              {editingMat ? "Сохранить" : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Модалка назначения судей на событие */}
      <Dialog open={judgesEventDialogOpen} onOpenChange={setJudgesEventDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Назначить судей на соревнование</DialogTitle>
            <DialogDescription>
              Выберите судей, которые будут судить это соревнование
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4 max-h-[400px] overflow-y-auto">
            {allJudges.length === 0 ? (
              <p className="text-gray-500">Нет доступных судей</p>
            ) : (
              allJudges.map((judge) => (
                <div key={judge.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`judge-${judge.id}`}
                    checked={selectedEventJudges.includes(judge.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedEventJudges([...selectedEventJudges, judge.id]);
                      } else {
                        setSelectedEventJudges(
                          selectedEventJudges.filter((id) => id !== judge.id)
                        );
                      }
                    }}
                  />
                  <Label
                    htmlFor={`judge-${judge.id}`}
                    className="flex-1 cursor-pointer"
                  >
                    {judge.lastName} {judge.firstName} {judge.middleName || ""}
                  </Label>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setJudgesEventDialogOpen(false)}
            >
              Отмена
            </Button>
            <Button onClick={handleAssignJudgesToEvent}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Модалка назначения судей на ковёр */}
      <Dialog open={judgesMatDialogOpen} onOpenChange={setJudgesMatDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Назначить судей на ковёр "{selectedMat?.name}"
            </DialogTitle>
            <DialogDescription>
              Выберите судей из числа назначенных на соревнование
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4 max-h-[400px] overflow-y-auto">
            {eventJudges.length === 0 ? (
              <p className="text-gray-500">
                Сначала назначьте судей на соревнование
              </p>
            ) : (
              eventJudges.map((judge) => (
                <div key={judge.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`mat-judge-${judge.id}`}
                    checked={selectedMatJudges.includes(judge.id)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedMatJudges([...selectedMatJudges, judge.id]);
                      } else {
                        setSelectedMatJudges(
                          selectedMatJudges.filter((id) => id !== judge.id)
                        );
                      }
                    }}
                  />
                  <Label
                    htmlFor={`mat-judge-${judge.id}`}
                    className="flex-1 cursor-pointer"
                  >
                    {judge.lastName} {judge.firstName} {judge.middleName || ""}
                  </Label>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setJudgesMatDialogOpen(false)}
            >
              Отмена
            </Button>
            <Button onClick={handleAssignJudgesToMat}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

