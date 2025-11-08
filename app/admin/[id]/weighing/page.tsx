"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useLazyQuery } from "@apollo/client";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { toast } from "sonner";
import { DISCIPLINES, FIND_WEIGHT_CATEGORY, GET_COMPETITION_REGISTRATIONS_BY_EVENT } from "@/entities/participant/model/queries";
import { CREATE_PARTICIPANT, REGISTER_FOR_COMPETITION, UPDATE_PARTICIPANT, UPDATE_COMPETITION_REGISTRATION } from "@/entities/participant/model/mutations";
import { formatDate } from "@/shared/lib/date/formatDate";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { Search, Edit } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

type WeightCategory = {
  id: string;
  externalId: string;
  weight: number;
  isOpen: boolean;
  label: string;
  gender: string;
  ageGroup: {
    id: string;
    name: string;
    minAge: number;
    maxAge: number;
  };
  discipline: {
    id: string;
    name: string;
    displayName: string;
  };
};

type CompetitionRegistration = {
  id: string;
  participant: {
    id: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
    weight: number;
    organization?: string | null;
    phone?: string | null;
    email?: string | null;
  };
  weightCategory: {
    id: string;
    externalId: string;
    label: string;
    weight: number;
    isOpen: boolean;
    gender: string;
    ageGroup: {
      name: string;
    };
    discipline: {
      id: string;
      name: string;
      displayName: string;
    };
  };
  status: string;
  registrationDate: string;
};

export default function WeighingPage() {
  const params = useParams();
  const eventId = params.id as string;

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "",
    weight: "",
    organization: "",
    disciplineName: "",
  });

  const [foundCategory, setFoundCategory] = useState<WeightCategory | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [validationErrors, setValidationErrors] = useState<{
    firstName?: boolean;
    lastName?: boolean;
    dateOfBirth?: boolean;
    gender?: boolean;
    weight?: boolean;
    disciplineName?: boolean;
  }>({});

  const [editingRegistration, setEditingRegistration] = useState<CompetitionRegistration | null>(null);
  const [editFormData, setEditFormData] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "",
    weight: "",
    organization: "",
    disciplineName: "",
  });
  const [editFoundCategory, setEditFoundCategory] = useState<WeightCategory | null>(null);

  // GraphQL queries and mutations
  const { data: registrationsData, loading: registrationsLoading } = useQuery<{
    competitionRegistrationsByEvent: CompetitionRegistration[];
  }>(GET_COMPETITION_REGISTRATIONS_BY_EVENT, {
    variables: { eventId },
    fetchPolicy: "cache-and-network",
  });

  const [createParticipant, { loading: creatingParticipant }] = useMutation(CREATE_PARTICIPANT);
  const [registerForCompetition, { loading: registering }] = useMutation(REGISTER_FOR_COMPETITION, {
    refetchQueries: [{ query: GET_COMPETITION_REGISTRATIONS_BY_EVENT, variables: { eventId } }],
  });
  const [updateParticipant, { loading: updatingParticipant }] = useMutation(UPDATE_PARTICIPANT);
  const [updateCompetitionRegistration, { loading: updatingRegistration }] = useMutation(UPDATE_COMPETITION_REGISTRATION, {
    refetchQueries: [{ query: GET_COMPETITION_REGISTRATIONS_BY_EVENT, variables: { eventId } }],
  });

  const [findWeightCategory, { loading: findingCategory }] = useLazyQuery<{ findWeightCategory: WeightCategory | null }>(
    FIND_WEIGHT_CATEGORY,
    {
      onCompleted: (data) => {
        if (data?.findWeightCategory) {
          setFoundCategory(data.findWeightCategory);
          setValidationErrors({});
          toast.success("Весовая категория найдена");
        } else {
          setFoundCategory(null);
          toast.error("Подходящая весовая категория не найдена");
        }
        setIsSearching(false);
      },
      onError: (error) => {
        toast.error("Ошибка при поиске категории: " + (error.message || "Неизвестная ошибка"));
        setIsSearching(false);
      },
    }
  );

  const [findEditWeightCategory, { loading: findingEditCategory }] = useLazyQuery<{ findWeightCategory: WeightCategory | null }>(
    FIND_WEIGHT_CATEGORY,
    {
      onCompleted: (data) => {
        if (data?.findWeightCategory) {
          setEditFoundCategory(data.findWeightCategory);
          toast.success("Весовая категория найдена");
        } else {
          setEditFoundCategory(null);
          toast.error("Подходящая весовая категория не найдена");
        }
      },
      onError: (error) => {
        toast.error("Ошибка при поиске категории: " + (error.message || "Неизвестная ошибка"));
      },
    }
  );

  // Computed values
  const filteredRegistrations = useMemo(() => {
    if (!registrationsData?.competitionRegistrationsByEvent) return [];
    if (!searchQuery.trim()) return registrationsData.competitionRegistrationsByEvent;

    const query = searchQuery.toLowerCase().trim();
    
    return registrationsData.competitionRegistrationsByEvent.filter((registration) => {
      const fullName = `${registration.participant.lastName} ${registration.participant.firstName}`.toLowerCase();
      const weight = registration.participant.weight.toString();
      const organization = (registration.participant.organization || "").toLowerCase();
      const categoryLabel = registration.weightCategory.label.toLowerCase();
      const ageGroup = registration.weightCategory.ageGroup.name.toLowerCase();
      const disciplineDisplayName = registration.weightCategory.discipline.displayName === "Traditional Pankration"
        ? "традиционный панкратион"
        : registration.weightCategory.discipline.displayName === "Classical Pankration"
        ? "классический панкратион"
        : registration.weightCategory.discipline.displayName.toLowerCase();

      return (
        fullName.includes(query) ||
        weight.includes(query) ||
        organization.includes(query) ||
        categoryLabel.includes(query) ||
        ageGroup.includes(query) ||
        disciplineDisplayName.includes(query) ||
        registration.participant.firstName.toLowerCase().includes(query) ||
        registration.participant.lastName.toLowerCase().includes(query)
      );
    });
  }, [registrationsData, searchQuery]);

  // Helper functions
  const calculateAge = (dateOfBirth: string): number => {
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // Event handlers
  const handleFindCategory = async () => {
    const errors: typeof validationErrors = {};
    if (!formData.firstName) errors.firstName = true;
    if (!formData.lastName) errors.lastName = true;
    if (!formData.dateOfBirth) errors.dateOfBirth = true;
    if (!formData.gender) errors.gender = true;
    if (!formData.weight) errors.weight = true;
    if (!formData.disciplineName) errors.disciplineName = true;

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      toast.error("Заполните все обязательные поля");
      return;
    }

    setValidationErrors({});
    setIsSearching(true);
    
    findWeightCategory({
      variables: {
        age: calculateAge(formData.dateOfBirth),
        weight: parseFloat(formData.weight),
        gender: formData.gender as "MALE" | "FEMALE",
        disciplineName: formData.disciplineName,
      },
    });
  };

  const handleSubmit = async () => {
    if (!foundCategory) {
      toast.error("Сначала найдите весовую категорию");
      return;
    }

    try {
      const participantResult = await createParticipant({
        variables: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          dateOfBirth: new Date(formData.dateOfBirth).toISOString(),
          gender: formData.gender,
          weight: parseFloat(formData.weight),
          organization: formData.organization || null,
        },
      });

      const participantId = participantResult.data?.createParticipant?.id;
      if (!participantId) {
        throw new Error("Не удалось создать участника");
      }

      await registerForCompetition({
        variables: {
          participantId,
          eventId,
          weightCategoryId: foundCategory.id,
        },
      });

      toast.success("Спортсмен успешно взвешен и зарегистрирован");
      
      const savedGender = formData.gender;
      const savedDisciplineName = formData.disciplineName;
      setFormData({
        firstName: "",
        lastName: "",
        dateOfBirth: "",
        gender: savedGender,
        weight: "",
        organization: "",
        disciplineName: savedDisciplineName,
      });
      setFoundCategory(null);
    } catch (error: any) {
      toast.error("Ошибка при регистрации: " + (error.message || "Неизвестная ошибка"));
    }
  };

  const handleEdit = (registration: CompetitionRegistration) => {
    setEditingRegistration(registration);
    const participant = registration.participant;
    const dateOfBirth = new Date(participant.dateOfBirth).toISOString().split('T')[0];
    
    const disciplineName = registration.weightCategory.discipline.name === "traditional" 
      ? DISCIPLINES.TRADITIONAL.name 
      : registration.weightCategory.discipline.name === "classical"
      ? DISCIPLINES.CLASSICAL.name
      : registration.weightCategory.discipline.name;

    setEditFormData({
      firstName: participant.firstName,
      lastName: participant.lastName,
      dateOfBirth: dateOfBirth,
      gender: participant.gender,
      weight: participant.weight.toString(),
      organization: participant.organization || "",
      disciplineName: disciplineName,
    });

    setEditFoundCategory({
      id: registration.weightCategory.id,
      externalId: registration.weightCategory.externalId,
      weight: registration.weightCategory.weight,
      isOpen: registration.weightCategory.isOpen,
      label: registration.weightCategory.label,
      gender: registration.weightCategory.gender,
      ageGroup: {
        id: "",
        name: registration.weightCategory.ageGroup.name,
        minAge: 0,
        maxAge: 0,
      },
      discipline: {
        id: registration.weightCategory.discipline.id,
        name: registration.weightCategory.discipline.name,
        displayName: registration.weightCategory.discipline.displayName,
      },
    });
  };

  const handleFindEditCategory = async () => {
    if (!editFormData.firstName || !editFormData.lastName || !editFormData.dateOfBirth || !editFormData.gender || !editFormData.weight || !editFormData.disciplineName) {
      toast.error("Заполните все обязательные поля");
      return;
    }

    findEditWeightCategory({
      variables: {
        age: calculateAge(editFormData.dateOfBirth),
        weight: parseFloat(editFormData.weight),
        gender: editFormData.gender as "MALE" | "FEMALE",
        disciplineName: editFormData.disciplineName,
      },
    });
  };

  const handleSaveEdit = async () => {
    if (!editingRegistration || !editFoundCategory) {
      toast.error("Сначала найдите весовую категорию");
      return;
    }

    try {
      await updateParticipant({
        variables: {
          id: editingRegistration.participant.id,
          firstName: editFormData.firstName,
          lastName: editFormData.lastName,
          dateOfBirth: new Date(editFormData.dateOfBirth).toISOString(),
          gender: editFormData.gender,
          weight: parseFloat(editFormData.weight),
          organization: editFormData.organization || null,
        },
      });

      if (editFoundCategory.id !== editingRegistration.weightCategory.id) {
        await updateCompetitionRegistration({
          variables: {
            id: editingRegistration.id,
            weightCategoryId: editFoundCategory.id,
          },
        });
      }

      toast.success("Данные спортсмена успешно обновлены");
      setEditingRegistration(null);
      setEditFoundCategory(null);
    } catch (error: any) {
      toast.error("Ошибка при обновлении: " + (error.message || "Неизвестная ошибка"));
    }
  };

  // Effects
  useEffect(() => {
    if (typeof window === "undefined" || !eventId) return;

    const storageKey = `weighing_form_${eventId}`;
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setFormData((prev) => ({
          ...prev,
          gender: parsed.gender || "",
          disciplineName: parsed.disciplineName || "",
        }));
      } catch (e) {
        console.error("Error parsing stored form data:", e);
      }
    }
  }, [eventId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    
    const storageKey = `weighing_form_${eventId}`;
    localStorage.setItem(storageKey, JSON.stringify({
      gender: formData.gender,
      disciplineName: formData.disciplineName,
    }));
  }, [formData.gender, formData.disciplineName, eventId]);

  return (
    <div className="p-8 mx-auto w-fit">
      <h1 className="text-3xl font-bold mb-6">Взвешивание спортсменов</h1>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Данные спортсмена</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName" className="mb-1">Имя *</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => {
                  setFormData({ ...formData, firstName: e.target.value });
                  if (validationErrors.firstName) {
                    setValidationErrors({ ...validationErrors, firstName: false });
                  }
                }}
                placeholder="Имя"
                className={validationErrors.firstName ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
            </div>
            <div>
              <Label htmlFor="lastName" className="mb-1">Фамилия *</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => {
                  setFormData({ ...formData, lastName: e.target.value });
                  if (validationErrors.lastName) {
                    setValidationErrors({ ...validationErrors, lastName: false });
                  }
                }}
                placeholder="Фамилия"
                className={validationErrors.lastName ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="dateOfBirth" className="mb-1">Дата рождения *</Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => {
                  setFormData({ ...formData, dateOfBirth: e.target.value });
                  if (validationErrors.dateOfBirth) {
                    setValidationErrors({ ...validationErrors, dateOfBirth: false });
                  }
                }}
                className={validationErrors.dateOfBirth ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
            </div>
            <div>
              <Label htmlFor="gender" className="mb-1">Пол *</Label>
              <Select
                value={formData.gender}
                onValueChange={(value) => {
                  setFormData({ ...formData, gender: value });
                  if (validationErrors.gender) {
                    setValidationErrors({ ...validationErrors, gender: false });
                  }
                }}
              >
                <SelectTrigger className={validationErrors.gender ? "border-red-500 focus:ring-red-500" : ""}>
                  <SelectValue placeholder="Выберите пол" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Мужской</SelectItem>
                  <SelectItem value="FEMALE">Женский</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="weight" className="mb-1">Вес (кг) *</Label>
              <Input
                id="weight"
                type="number"
                step="0.1"
                value={formData.weight}
                onChange={(e) => {
                  setFormData({ ...formData, weight: e.target.value });
                  if (validationErrors.weight) {
                    setValidationErrors({ ...validationErrors, weight: false });
                  }
                }}
                placeholder="Вес в кг"
                className={validationErrors.weight ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
            </div>
            <div>
              <Label htmlFor="discipline" className="mb-1">Дисциплина *</Label>
              <Select
                value={formData.disciplineName}
                onValueChange={(value) => {
                  setFormData({ ...formData, disciplineName: value });
                  if (validationErrors.disciplineName) {
                    setValidationErrors({ ...validationErrors, disciplineName: false });
                  }
                }}
              >
                <SelectTrigger className={validationErrors.disciplineName ? "border-red-500 focus:ring-red-500" : ""}>
                  <SelectValue placeholder="Выберите дисциплину" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={DISCIPLINES.TRADITIONAL.name}>
                    {DISCIPLINES.TRADITIONAL.displayName}
                  </SelectItem>
                  <SelectItem value={DISCIPLINES.CLASSICAL.name}>
                    {DISCIPLINES.CLASSICAL.displayName}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="organization" className="mb-1">Организация</Label>
            <Input
              id="organization"
              value={formData.organization}
              onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
              placeholder="Название организации/клуба"
            />
          </div>

          <Button
            onClick={handleFindCategory}
            disabled={isSearching || findingCategory}
            className="w-full"
          >
            {isSearching || findingCategory ? "Поиск категории..." : "Определить весовую категорию"}
          </Button>

          {foundCategory && (
            <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
              <h3 className="font-semibold mb-2">Найдена весовая категория:</h3>
              <p>
                <strong>Категория:</strong> {foundCategory.label} кг
                {foundCategory.isOpen && " (открытая)"}
              </p>
              <p>
                <strong>Возрастная группа:</strong> {foundCategory.ageGroup.name}
              </p>
              <p>
                <strong>Дисциплина:</strong> {foundCategory.discipline.displayName}
              </p>
              <p>
                <strong>Пол:</strong> {foundCategory.gender === "MALE" ? "Мужской" : "Женский"}
              </p>
            </div>
          )}

          <Button
            onClick={handleSubmit}
            disabled={!foundCategory || creatingParticipant || registering}
            className="w-full mt-4"
            variant="default"
          >
            {creatingParticipant || registering
              ? "Регистрация..."
              : "Зарегистрировать спортсмена"}
          </Button>
        </CardContent>
      </Card>

      <Card className="max-w-2xl mt-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Взвешенные спортсмены</CardTitle>
            {registrationsData?.competitionRegistrationsByEvent && registrationsData.competitionRegistrationsByEvent.length > 0 && (
              <span className="text-sm text-gray-500">
                {filteredRegistrations.length} из {registrationsData.competitionRegistrationsByEvent.length}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {registrationsLoading ? (
            <p className="text-center text-gray-500 py-4">Загрузка...</p>
          ) : registrationsData?.competitionRegistrationsByEvent && registrationsData.competitionRegistrationsByEvent.length > 0 ? (
            <>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Поиск по имени, фамилии, организации, весу, категории, дисциплине..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {filteredRegistrations.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ФИО</TableHead>
                      <TableHead>Вес</TableHead>
                      <TableHead>Категория</TableHead>
                      <TableHead>Возрастная группа</TableHead>
                      <TableHead>Дисциплина</TableHead>
                      <TableHead>Дата регистрации</TableHead>
                      <TableHead className="w-[70px]">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRegistrations.map((registration) => {
                      const disciplineDisplayName = registration.weightCategory.discipline.displayName === "Traditional Pankration"
                        ? "Традиционный панкратион"
                        : registration.weightCategory.discipline.displayName === "Classical Pankration"
                        ? "Классический панкратион"
                        : registration.weightCategory.discipline.displayName;

                      return (
                        <TableRow key={registration.id}>
                          <TableCell className="font-medium">
                            {registration.participant.lastName} {registration.participant.firstName}
                          </TableCell>
                          <TableCell>{registration.participant.weight} кг</TableCell>
                          <TableCell>
                            {registration.weightCategory.label} кг
                            {registration.weightCategory.isOpen && " (открытая)"}
                          </TableCell>
                          <TableCell>{registration.weightCategory.ageGroup.name}</TableCell>
                          <TableCell>{disciplineDisplayName}</TableCell>
                          <TableCell>{formatDate(registration.registrationDate)}</TableCell>
                          <TableCell className="text-center">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(registration)}
                              className="h-8 w-8"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-gray-500 py-4">
                  Не найдено спортсменов по запросу &quot;{searchQuery}&quot;
                </p>
              )}
            </>
          ) : (
            <p className="text-center text-gray-500 py-4">Пока нет взвешенных спортсменов</p>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editingRegistration} onOpenChange={(open) => !open && setEditingRegistration(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Редактирование данных спортсмена</DialogTitle>
            <DialogDescription>
              Измените данные спортсмена и переопределите весовую категорию при необходимости
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="editFirstName" className="mb-1">Имя *</Label>
                <Input
                  id="editFirstName"
                  value={editFormData.firstName}
                  onChange={(e) => setEditFormData({ ...editFormData, firstName: e.target.value })}
                  placeholder="Имя"
                />
              </div>
              <div>
                <Label htmlFor="editLastName" className="mb-1">Фамилия *</Label>
                <Input
                  id="editLastName"
                  value={editFormData.lastName}
                  onChange={(e) => setEditFormData({ ...editFormData, lastName: e.target.value })}
                  placeholder="Фамилия"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="editDateOfBirth" className="mb-1">Дата рождения *</Label>
                <Input
                  id="editDateOfBirth"
                  type="date"
                  value={editFormData.dateOfBirth}
                  onChange={(e) => setEditFormData({ ...editFormData, dateOfBirth: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="editGender" className="mb-1">Пол *</Label>
                <Select
                  value={editFormData.gender}
                  onValueChange={(value) => setEditFormData({ ...editFormData, gender: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите пол" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MALE">Мужской</SelectItem>
                    <SelectItem value="FEMALE">Женский</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="editWeight" className="mb-1">Вес (кг) *</Label>
                <Input
                  id="editWeight"
                  type="number"
                  step="0.1"
                  value={editFormData.weight}
                  onChange={(e) => setEditFormData({ ...editFormData, weight: e.target.value })}
                  placeholder="Вес в кг"
                />
              </div>
              <div>
                <Label htmlFor="editDiscipline" className="mb-1">Дисциплина *</Label>
                <Select
                  value={editFormData.disciplineName}
                  onValueChange={(value) => setEditFormData({ ...editFormData, disciplineName: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите дисциплину" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={DISCIPLINES.TRADITIONAL.name}>
                      {DISCIPLINES.TRADITIONAL.displayName}
                    </SelectItem>
                    <SelectItem value={DISCIPLINES.CLASSICAL.name}>
                      {DISCIPLINES.CLASSICAL.displayName}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="editOrganization" className="mb-1">Организация</Label>
              <Input
                id="editOrganization"
                value={editFormData.organization}
                onChange={(e) => setEditFormData({ ...editFormData, organization: e.target.value })}
                placeholder="Название организации/клуба"
              />
            </div>

            <Button
              onClick={handleFindEditCategory}
              disabled={findingEditCategory}
              className="w-full"
            >
              {findingEditCategory ? "Поиск категории..." : "Определить весовую категорию"}
            </Button>

            {editFoundCategory && (
              <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                <h3 className="font-semibold mb-2">Найдена весовая категория:</h3>
                <p>
                  <strong>Категория:</strong> {editFoundCategory.label} кг
                  {editFoundCategory.isOpen && " (открытая)"}
                </p>
                <p>
                  <strong>Возрастная группа:</strong> {editFoundCategory.ageGroup.name}
                </p>
                <p>
                  <strong>Дисциплина:</strong> {editFoundCategory.discipline.displayName === "Traditional Pankration"
                    ? "Традиционный панкратион"
                    : editFoundCategory.discipline.displayName === "Classical Pankration"
                    ? "Классический панкратион"
                    : editFoundCategory.discipline.displayName}
                </p>
                <p>
                  <strong>Пол:</strong> {editFoundCategory.gender === "MALE" ? "Мужской" : "Женский"}
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditingRegistration(null);
                setEditFoundCategory(null);
              }}
            >
              Отмена
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={!editFoundCategory || updatingParticipant || updatingRegistration}
            >
              {updatingParticipant || updatingRegistration ? "Сохранение..." : "Сохранить изменения"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
