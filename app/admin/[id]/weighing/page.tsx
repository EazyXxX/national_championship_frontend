"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useLazyQuery } from "@apollo/client";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { toast } from "sonner";
import { GET_DISCIPLINES, FIND_WEIGHT_CATEGORY } from "@/entities/participant/model/queries";
import { CREATE_PARTICIPANT, REGISTER_FOR_COMPETITION } from "@/entities/participant/model/mutations";

type Discipline = {
  id: string;
  name: string;
  displayName: string;
};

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

export default function WeighingPage() {
  const params = useParams();
  const eventId = params.id as string;

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "",
    weight: "",
    phone: "",
    email: "",
    disciplineId: "",
  });

  const [foundCategory, setFoundCategory] = useState<WeightCategory | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const { data: disciplinesData, loading: disciplinesLoading, error: disciplinesError } = useQuery<{ disciplines: Discipline[] }>(
    GET_DISCIPLINES,
    {
      errorPolicy: "all",
      fetchPolicy: "cache-and-network",
      onCompleted: (data) => {
        console.log("Disciplines loaded:", data);
        console.log("Disciplines count:", data?.disciplines?.length);
      },
      onError: (error) => {
        console.error("Error loading disciplines:", error);
        console.error("Error details:", {
          message: error.message,
          graphQLErrors: error.graphQLErrors,
          networkError: error.networkError,
        });
      },
    }
  );

  const [createParticipant, { loading: creatingParticipant }] = useMutation(CREATE_PARTICIPANT);
  const [registerForCompetition, { loading: registering }] = useMutation(REGISTER_FOR_COMPETITION);

  // Отладка состояния дисциплин
  useEffect(() => {
    console.log("Disciplines state:", {
      loading: disciplinesLoading,
      error: disciplinesError,
      data: disciplinesData,
      disciplinesCount: disciplinesData?.disciplines?.length,
    });
  }, [disciplinesLoading, disciplinesError, disciplinesData]);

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

  const [findWeightCategory, { loading: findingCategory }] = useLazyQuery<{ findWeightCategory: WeightCategory | null }>(
    FIND_WEIGHT_CATEGORY,
    {
      onCompleted: (data) => {
        if (data?.findWeightCategory) {
          setFoundCategory(data.findWeightCategory);
          toast.success("Весовая категория найдена");
        } else {
          setFoundCategory(null);
          toast.error("Подходящая весовая категория не найдена");
        }
        setIsSearching(false);
      },
      onError: (error) => {
        console.error("Error finding weight category:", error);
        toast.error("Ошибка при поиске категории: " + (error.message || "Неизвестная ошибка"));
        setIsSearching(false);
      },
    }
  );

  const handleFindCategory = async () => {
    if (!formData.firstName || !formData.lastName || !formData.dateOfBirth || !formData.gender || !formData.weight || !formData.disciplineId) {
      toast.error("Заполните все обязательные поля");
      return;
    }

    setIsSearching(true);
    const age = calculateAge(formData.dateOfBirth);
    const weight = parseFloat(formData.weight);

    findWeightCategory({
      variables: {
        age,
        weight,
        gender: formData.gender as "MALE" | "FEMALE",
        disciplineId: formData.disciplineId,
      },
    });
  };

  const handleSubmit = async () => {
    if (!foundCategory) {
      toast.error("Сначала найдите весовую категорию");
      return;
    }

    try {
      // Создаем участника
      const participantResult = await createParticipant({
        variables: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          dateOfBirth: new Date(formData.dateOfBirth).toISOString(),
          gender: formData.gender,
          weight: parseFloat(formData.weight),
          phone: formData.phone || null,
          email: formData.email || null,
        },
      });

      const participantId = participantResult.data?.createParticipant?.id;

      if (!participantId) {
        throw new Error("Не удалось создать участника");
      }

      // Регистрируем на соревнование
      await registerForCompetition({
        variables: {
          participantId,
          eventId,
          weightCategoryId: foundCategory.id,
        },
      });

      toast.success("Спортсмен успешно взвешен и зарегистрирован");
      
      // Очищаем форму
      setFormData({
        firstName: "",
        lastName: "",
        dateOfBirth: "",
        gender: "",
        weight: "",
        phone: "",
        email: "",
        disciplineId: "",
      });
      setFoundCategory(null);
    } catch (error: any) {
      console.error("Error registering participant:", error);
      toast.error("Ошибка при регистрации: " + (error.message || "Неизвестная ошибка"));
    }
  };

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
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                placeholder="Имя"
              />
            </div>
            <div>
              <Label htmlFor="lastName" className="mb-1">Фамилия *</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                placeholder="Фамилия"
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
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="gender" className="mb-1">Пол *</Label>
              <Select
                value={formData.gender}
                onValueChange={(value) => setFormData({ ...formData, gender: value })}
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
              <Label htmlFor="weight" className="mb-1">Вес (кг) *</Label>
              <Input
                id="weight"
                type="number"
                step="0.1"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                placeholder="Вес в кг"
              />
            </div>
            <div>
              <Label htmlFor="discipline" className="mb-1">Дисциплина *</Label>
              <Select
                value={formData.disciplineId}
                onValueChange={(value) => setFormData({ ...formData, disciplineId: value })}
                disabled={disciplinesLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={disciplinesLoading ? "Загрузка..." : "Выберите дисциплину"} />
                </SelectTrigger>
                <SelectContent>
                  {disciplinesLoading && (
                    <SelectItem value="loading" disabled>
                      Загрузка дисциплин...
                    </SelectItem>
                  )}
                  {disciplinesError && (
                    <SelectItem value="error" disabled>
                      Ошибка загрузки дисциплин
                    </SelectItem>
                  )}
                  {!disciplinesLoading && !disciplinesError && disciplinesData?.disciplines && disciplinesData.disciplines.length === 0 && (
                    <SelectItem value="empty" disabled>
                      Дисциплины не найдены в базе данных
                    </SelectItem>
                  )}
                  {!disciplinesLoading && disciplinesData?.disciplines && disciplinesData.disciplines.length > 0 && disciplinesData.disciplines.map((discipline) => {
                    // Отображаем русские названия для лучшего UX
                    const displayName = discipline.displayName === "Traditional Pankration" 
                      ? "Традиционный панкратион"
                      : discipline.displayName === "Classical Pankration"
                      ? "Классический панкратион"
                      : discipline.displayName;
                    
                    return (
                      <SelectItem key={discipline.id} value={discipline.id}>
                        {displayName}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {disciplinesError && (
                <p className="text-sm text-red-500 mt-1">
                  Ошибка: {disciplinesError.message}
                </p>
              )}
              {!disciplinesLoading && disciplinesData?.disciplines && disciplinesData.disciplines.length === 0 && (
                <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">
                  Дисциплины не найдены в базе данных. Они должны инициализироваться автоматически при первом запуске сервера.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone" className="mb-1">Телефон</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="Телефон"
              />
            </div>
            <div>
              <Label htmlFor="email" className="mb-1">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Email"
              />
            </div>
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
    </div>
  );
}

