"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useLazyQuery } from "@apollo/client";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { toast } from "sonner";
import { DISCIPLINES, FIND_WEIGHT_CATEGORY, GET_COMPETITION_REGISTRATIONS_BY_EVENT } from "@/entities/participant/model/queries";
import { CREATE_PARTICIPANT, REGISTER_FOR_COMPETITION, UPDATE_PARTICIPANT, UPDATE_COMPETITION_REGISTRATION, UNREGISTER_FROM_COMPETITION } from "@/entities/participant/model/mutations";
import { GET_EVENT_REGISTRATIONS_BY_EVENT } from "@/entities/event/model/queries";
import { DELETE_EVENT_REGISTRATION } from "@/entities/event/model/mutations";
import { formatDate } from "@/shared/lib/date/formatDate";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { Search, Edit, ArrowUpDown, Check, Trash2 } from "lucide-react";
import { DatePicker } from "@/shared/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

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
    middleName?: string | null;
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
  isPaid: boolean;
  registrationDate: string;
};

type EventRegistration = {
  id: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatar: string | null;
    organization: string | null;
    gender: string | null;
    dateOfBirth: string | null;
  };
  event: {
    id: string;
    title: string;
  };
};

export default function WeighingPage() {
  const params = useParams();
  const eventId = (params?.id as string) || "";

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    middleName: "",
    dateOfBirth: undefined as Date | undefined,
    gender: "",
    weight: "",
    organization: "",
    disciplineName: "",
  });

  const [foundCategory, setFoundCategory] = useState<WeightCategory | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [allRegistrationsSearchQuery, setAllRegistrationsSearchQuery] = useState("");
  const [paymentSortOrder, setPaymentSortOrder] = useState<"asc" | "desc" | null>(null);
  const [weighedPaymentSortOrder, setWeighedPaymentSortOrder] = useState<"asc" | "desc" | null>(null);
  const [selectedEventRegistrationId, setSelectedEventRegistrationId] = useState<string | null>(null);
  const [visibleAllRegistrationsCount, setVisibleAllRegistrationsCount] = useState(10);
  const [visibleRegistrationsCount, setVisibleRegistrationsCount] = useState(10);
  const allRegistrationsScrollRef = useRef<HTMLDivElement>(null);
  const registrationsScrollRef = useRef<HTMLDivElement>(null);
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
    middleName: "",
    dateOfBirth: undefined as Date | undefined,
    gender: "",
    weight: "",
    organization: "",
    disciplineName: "",
  });
  const [editFoundCategory, setEditFoundCategory] = useState<WeightCategory | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // GraphQL queries and mutations
  const { data: registrationsData, loading: registrationsLoading, refetch: registrationsRefetch } = useQuery<{
    competitionRegistrationsByEvent: CompetitionRegistration[];
  }>(GET_COMPETITION_REGISTRATIONS_BY_EVENT, {
    variables: { eventId },
    fetchPolicy: "cache-and-network",
  });

  const { data: eventRegistrationsData, loading: eventRegistrationsLoading, refetch: eventRegistrationsRefetch } = useQuery<{
    eventRegistrationsByEvent: EventRegistration[];
  }>(GET_EVENT_REGISTRATIONS_BY_EVENT, {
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
  const [deleteEventRegistration] = useMutation(DELETE_EVENT_REGISTRATION, {
    refetchQueries: [{ query: GET_EVENT_REGISTRATIONS_BY_EVENT, variables: { eventId } }],
  });
  const [unregisterFromCompetition, { loading: deletingRegistration }] = useMutation(UNREGISTER_FROM_COMPETITION, {
    refetchQueries: [
      { query: GET_COMPETITION_REGISTRATIONS_BY_EVENT, variables: { eventId } },
      { query: GET_EVENT_REGISTRATIONS_BY_EVENT, variables: { eventId } },
    ],
  });

  const [findWeightCategory, { loading: findingCategory, data: findCategoryData, error: findCategoryError }] = useLazyQuery<{ findWeightCategory: WeightCategory | null }>(
    FIND_WEIGHT_CATEGORY
  );

  const [findEditWeightCategory, { loading: findingEditCategory, data: findEditCategoryData, error: findEditCategoryError }] = useLazyQuery<{ findWeightCategory: WeightCategory | null }>(
    FIND_WEIGHT_CATEGORY
  );

  // Обработка результатов поиска категории
  useEffect(() => {
    if (findCategoryData) {
      if (findCategoryData.findWeightCategory) {
        setFoundCategory(findCategoryData.findWeightCategory);
        setValidationErrors({});
        toast.success("Весовая категория найдена");
      } else {
        setFoundCategory(null);
        toast.error("Подходящая весовая категория не найдена");
      }
      setIsSearching(false);
    }
  }, [findCategoryData]);

  useEffect(() => {
    if (findCategoryError) {
      toast.error("Ошибка при поиске категории: " + (findCategoryError.message || "Неизвестная ошибка"));
      setIsSearching(false);
    }
  }, [findCategoryError]);

  // Обработка результатов поиска категории для редактирования
  useEffect(() => {
    if (findEditCategoryData) {
      if (findEditCategoryData.findWeightCategory) {
        setEditFoundCategory(findEditCategoryData.findWeightCategory);
        toast.success("Весовая категория найдена");
      } else {
        setEditFoundCategory(null);
        toast.error("Подходящая весовая категория не найдена");
      }
    }
  }, [findEditCategoryData]);

  useEffect(() => {
    if (findEditCategoryError) {
      toast.error("Ошибка при поиске категории: " + (findEditCategoryError.message || "Неизвестная ошибка"));
    }
  }, [findEditCategoryError]);

  // Helper functions
  const calculateAge = (dateOfBirth: Date | undefined): number => {
    if (!dateOfBirth) return 0;
    const birthDate = dateOfBirth;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // Определяет, оплачен ли EventRegistration (сопоставляет с CompetitionRegistration)
  const getEventRegistrationPaymentStatus = (eventReg: EventRegistration): boolean => {
    if (!registrationsData?.competitionRegistrationsByEvent) return false;

    const userEmail = eventReg.user.email?.toLowerCase();
    const userName = eventReg.user.name || "";
    const nameParts = userName.trim().split(/\s+/);
    const userLastName = nameParts[0] || "";
    const userFirstName = nameParts[1] || "";
    const userDateOfBirth = eventReg.user.dateOfBirth;

    // Ищем соответствующий CompetitionRegistration
    const matchingCompReg = registrationsData.competitionRegistrationsByEvent.find((compReg) => {
      const participant = compReg.participant;

      // Проверяем по email
      if (userEmail && participant.email && participant.email.toLowerCase() === userEmail) {
        return true;
      }

      // Проверяем по имени, фамилии и дате рождения
      if (userDateOfBirth) {
        const userDob = new Date(userDateOfBirth).toISOString().split('T')[0];
        const participantDob = new Date(participant.dateOfBirth).toISOString().split('T')[0];

        if (
          participant.lastName.toLowerCase() === userLastName.toLowerCase() &&
          participant.firstName.toLowerCase() === userFirstName.toLowerCase() &&
          participantDob === userDob
        ) {
          return true;
        }
      }

      return false;
    });

    return matchingCompReg?.isPaid || false;
  };

  // Computed values
  const filteredRegistrations = useMemo(() => {
    if (!registrationsData?.competitionRegistrationsByEvent) return [];

    let filtered = registrationsData.competitionRegistrationsByEvent;

    // Применяем поиск
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();

      filtered = filtered.filter((registration) => {
        const fullName = `${registration.participant.lastName} ${registration.participant.firstName} ${registration.participant.middleName || ""}`.toLowerCase();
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
          registration.participant.lastName.toLowerCase().includes(query) ||
          (registration.participant.middleName || "").toLowerCase().includes(query)
        );
      });
    }

    // Применяем сортировку по оплате
    if (weighedPaymentSortOrder) {
      filtered = [...filtered].sort((firstRegistration, secondRegistration) => {
        const firstPaid = firstRegistration.isPaid;
        const secondPaid = secondRegistration.isPaid;

        if (weighedPaymentSortOrder === "asc") {
          return firstPaid === secondPaid ? 0 : firstPaid ? 1 : -1;
        } else {
          return firstPaid === secondPaid ? 0 : firstPaid ? -1 : 1;
        }
      });
    }

    return filtered;
  }, [registrationsData, searchQuery, weighedPaymentSortOrder]);

  const filteredAllRegistrations = useMemo(() => {
    if (!eventRegistrationsData?.eventRegistrationsByEvent) return [];

    let filtered = eventRegistrationsData.eventRegistrationsByEvent;

    // Исключаем тех, кто уже взвешен (есть в списке взвешенных)
    if (registrationsData?.competitionRegistrationsByEvent) {
      filtered = filtered.filter((eventReg) => {
        const userEmail = eventReg.user.email?.toLowerCase();
        const userName = eventReg.user.name || "";
        const nameParts = userName.trim().split(/\s+/);
        const userLastName = nameParts[0] || "";
        const userFirstName = nameParts[1] || "";
        const userDateOfBirth = eventReg.user.dateOfBirth;

        // Проверяем, не взвешен ли уже этот пользователь
        const isAlreadyWeighed = registrationsData.competitionRegistrationsByEvent.some((compReg) => {
          const participant = compReg.participant;

          // Проверяем по email
          if (userEmail && participant.email && participant.email.toLowerCase() === userEmail) {
            return true;
          }

          // Проверяем по имени, фамилии и дате рождения
          if (userDateOfBirth) {
            const userDob = new Date(userDateOfBirth).toISOString().split('T')[0];
            const participantDob = new Date(participant.dateOfBirth).toISOString().split('T')[0];

            if (
              participant.lastName.toLowerCase() === userLastName.toLowerCase() &&
              participant.firstName.toLowerCase() === userFirstName.toLowerCase() &&
              participantDob === userDob
            ) {
              return true;
            }
          }

          return false;
        });

        return !isAlreadyWeighed;
      });
    }

    // Применяем поиск
    if (allRegistrationsSearchQuery.trim()) {
      const query = allRegistrationsSearchQuery.toLowerCase().trim();
      filtered = filtered.filter((registration) => {
        const name = (registration.user.name || "").toLowerCase();
        const email = (registration.user.email || "").toLowerCase();

        return (
          name.includes(query) ||
          email.includes(query)
        );
      });
    }

    // Применяем сортировку по оплате
    if (paymentSortOrder) {
      filtered = [...filtered].sort((firstRegistration, secondRegistration) => {
        const firstPaid = getEventRegistrationPaymentStatus(firstRegistration);
        const secondPaid = getEventRegistrationPaymentStatus(secondRegistration);

        if (paymentSortOrder === "asc") {
          return firstPaid === secondPaid ? 0 : firstPaid ? 1 : -1;
        } else {
          return firstPaid === secondPaid ? 0 : firstPaid ? -1 : 1;
        }
      });
    }

    return filtered;
  }, [eventRegistrationsData, registrationsData, allRegistrationsSearchQuery, paymentSortOrder]);

  const displayedAllRegistrations = useMemo(() => {
    return filteredAllRegistrations.slice(0, visibleAllRegistrationsCount);
  }, [filteredAllRegistrations, visibleAllRegistrationsCount]);

  const displayedRegistrations = useMemo(() => {
    // Показываем все записи для скролла
    return filteredRegistrations;
  }, [filteredRegistrations]);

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
          middleName: formData.middleName || null,
          dateOfBirth: formData.dateOfBirth ? formData.dateOfBirth.toISOString() : new Date().toISOString(),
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
        middleName: "",
        dateOfBirth: undefined,
        gender: savedGender,
        weight: "",
        organization: "",
        disciplineName: savedDisciplineName,
      });
      setFoundCategory(null);
      setSelectedEventRegistrationId(null);

      // Обновляем список взвешенных (список зарегистрированных обновится автоматически через фильтрацию)
      await registrationsRefetch();
    } catch (error: any) {
      toast.error("Ошибка при регистрации: " + (error.message || "Неизвестная ошибка"));
    }
  };

  const handleEdit = (registration: CompetitionRegistration) => {
    setEditingRegistration(registration);
    setShowDeleteConfirm(false);
    const participant = registration.participant;
    const dateOfBirth = new Date(participant.dateOfBirth);

    const disciplineName = registration.weightCategory.discipline.name === "traditional"
      ? DISCIPLINES.TRADITIONAL.name
      : registration.weightCategory.discipline.name === "classical"
        ? DISCIPLINES.CLASSICAL.name
        : registration.weightCategory.discipline.name;

    setEditFormData({
      firstName: participant.firstName,
      lastName: participant.lastName,
      middleName: participant.middleName || "",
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

  const handleDeleteRegistration = async () => {
    if (!editingRegistration) return;

    try {
      await unregisterFromCompetition({
        variables: {
          id: editingRegistration.id,
        },
      });

      toast.success("Запись о взвешивании удалена");
      setEditingRegistration(null);
      setEditFoundCategory(null);
      setShowDeleteConfirm(false);

      // Обновляем списки
      await registrationsRefetch();
      await eventRegistrationsRefetch();
    } catch (error: any) {
      toast.error("Ошибка при удалении: " + (error.message || "Неизвестная ошибка"));
    }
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
          middleName: editFormData.middleName || null,
          dateOfBirth: editFormData.dateOfBirth ? editFormData.dateOfBirth.toISOString() : new Date().toISOString(),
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

  const handleSelectRegisteredUser = (registration: EventRegistration) => {
    const userName = registration.user.name || "";
    const nameParts = userName.trim().split(/\s+/);

    // Разбиваем ФИО: обычно фамилия, имя, отчество
    let lastName = "";
    let firstName = "";
    let middleName = "";

    if (nameParts.length >= 2) {
      lastName = nameParts[0];
      firstName = nameParts[1];
      middleName = nameParts.slice(2).join(" ") || "";
    } else if (nameParts.length === 1) {
      lastName = nameParts[0];
    }

    // Преобразуем дату рождения в Date объект
    let dateOfBirthDate: Date | undefined = undefined;
    if (registration.user.dateOfBirth) {
      dateOfBirthDate = new Date(registration.user.dateOfBirth);
    }

    setFormData({
      ...formData,
      lastName,
      firstName,
      middleName,
      dateOfBirth: dateOfBirthDate,
      organization: registration.user.organization || "",
      gender: registration.user.gender || "",
    });

    // Сохраняем ID регистрации для последующего удаления
    setSelectedEventRegistrationId(registration.id);

    toast.success("Данные пользователя перенесены в форму");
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

  // Сброс счетчиков при изменении фильтров
  useEffect(() => {
    setVisibleAllRegistrationsCount(10);
  }, [allRegistrationsSearchQuery, paymentSortOrder]);

  useEffect(() => {
    setVisibleRegistrationsCount(10);
  }, [searchQuery, weighedPaymentSortOrder]);

  // Бесконечный скролл для списка зарегистрированных
  useEffect(() => {
    const container = allRegistrationsScrollRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isNearBottom = scrollTop + clientHeight >= scrollHeight - 10;

      if (isNearBottom && visibleAllRegistrationsCount < filteredAllRegistrations.length) {
        setVisibleAllRegistrationsCount((prev) => Math.min(prev + 10, filteredAllRegistrations.length));
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [visibleAllRegistrationsCount, filteredAllRegistrations.length]);

  // Бесконечный скролл для списка взвешенных
  useEffect(() => {
    const container = registrationsScrollRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isNearBottom = scrollTop + clientHeight >= scrollHeight - 10;

      if (isNearBottom && visibleRegistrationsCount < filteredRegistrations.length) {
        setVisibleRegistrationsCount((prev) => Math.min(prev + 10, filteredRegistrations.length));
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [visibleRegistrationsCount, filteredRegistrations.length]);

  return (
    <div className="p-8 mx-auto w-fit">
      <h1 className="text-3xl font-bold mb-6">Взвешивание спортсменов</h1>

      <Card className="max-w-5xl">
        <CardHeader>
          <CardTitle>Данные спортсмена</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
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
            <div>
              <Label htmlFor="middleName" className="mb-1">Отчество</Label>
              <Input
                id="middleName"
                value={formData.middleName}
                onChange={(e) => setFormData({ ...formData, middleName: e.target.value })}
                placeholder="Отчество"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div>
              <Label className="mb-1">Дата рождения *</Label>
              <DatePicker
                date={formData.dateOfBirth}
                onSelect={(date) => {
                  setFormData({ ...formData, dateOfBirth: date });
                  if (validationErrors.dateOfBirth) {
                    setValidationErrors({ ...validationErrors, dateOfBirth: false });
                  }
                }}
                placeholder="Дата рождения"
                error={validationErrors.dateOfBirth}
              />
            </div>
            <div>
              <Label htmlFor="weight" className="mb-1">Вес (кг) *</Label>
              <Input
                id="weight"
                type="number"
                step="1"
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
                <SelectTrigger className={`w-full ${validationErrors.gender ? "border-red-500 focus:ring-red-500" : ""}`}>
                  <SelectValue placeholder="Выберите пол" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Мужской</SelectItem>
                  <SelectItem value="FEMALE">Женский</SelectItem>
                </SelectContent>
              </Select>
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

          <div className="grid grid-cols-1 gap-4">
            <div>
              <Label htmlFor="organization" className="mb-1">Организация</Label>
              <Input
                id="organization"
                value={formData.organization}
                onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                placeholder="Название организации/клуба"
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
            <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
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

      <Card className="max-w-5xl mt-8 bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Зарегистрированные спортсмены</CardTitle>
            {eventRegistrationsData?.eventRegistrationsByEvent && eventRegistrationsData.eventRegistrationsByEvent.length > 0 && (
              <span className="text-sm text-gray-500">
                {filteredAllRegistrations.length} из {eventRegistrationsData.eventRegistrationsByEvent.length}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {eventRegistrationsLoading ? (
            <p className="text-center text-gray-500 py-4">Загрузка...</p>
          ) : eventRegistrationsData?.eventRegistrationsByEvent && eventRegistrationsData.eventRegistrationsByEvent.length > 0 ? (
            <>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Поиск по имени, email..."
                  value={allRegistrationsSearchQuery}
                  onChange={(e) => setAllRegistrationsSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {filteredAllRegistrations.length > 0 ? (
                <div
                  ref={allRegistrationsScrollRef}
                  className="max-h-[600px] overflow-y-auto"
                >
                  <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                      <TableRow>
                        <TableHead className="w-[50px]">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onPointerDown={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                }}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (paymentSortOrder === null) {
                                    setPaymentSortOrder("asc");
                                  } else if (paymentSortOrder === "asc") {
                                    setPaymentSortOrder("desc");
                                  } else {
                                    setPaymentSortOrder(null);
                                  }
                                }}
                              >
                                <ArrowUpDown className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Сортировка по оплате</p>
                            </TooltipContent>
                          </Tooltip>
                        </TableHead>
                        <TableHead>Имя</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Дата регистрации</TableHead>
                        <TableHead>Оплата</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayedAllRegistrations.map((registration) => {
                        const isPaid = getEventRegistrationPaymentStatus(registration);
                        const isUnpaid = !isPaid;
                        return (
                          <TableRow
                            key={registration.id}
                            className={`cursor-pointer hover:bg-blue-100/50 dark:hover:bg-blue-900/20 ${isUnpaid ? "bg-orange-50 dark:bg-orange-950/20 hover:bg-orange-100 dark:hover:bg-orange-950/30" : ""
                              }`}
                            onClick={() => handleSelectRegisteredUser(registration)}
                          >
                            <TableCell className="text-center w-[50px]">
                              {isPaid && <Check className="h-4 w-4 text-green-600 dark:text-green-400" />}
                            </TableCell>
                            <TableCell className="font-medium">
                              {registration.user.name || "Без имени"}
                            </TableCell>
                            <TableCell>{registration.user.email}</TableCell>
                            <TableCell>{formatDate(registration.createdAt)}</TableCell>
                            <TableCell>
                              {isPaid ? (
                                <span className="text-green-600 dark:text-green-400 font-medium">Оплачено</span>
                              ) : (
                                <span className="text-orange-600 dark:text-orange-400 font-medium">Не оплачено</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">
                  Не найдено спортсменов по запросу &quot;{allRegistrationsSearchQuery}&quot;
                </p>
              )}
            </>
          ) : (
            <p className="text-center text-gray-500 py-4">
              Все зарегистрированные, не прошедшие взвешивание спортсмены будут отображаться здесь.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="max-w-5xl mt-8 bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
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
                <div
                  ref={registrationsScrollRef}
                  className="max-h-[600px] overflow-y-auto overflow-x-hidden"
                >
                  <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                      <TableRow>
                        <TableHead className="w-[50px]">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onPointerDown={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                }}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (weighedPaymentSortOrder === null) {
                                    setWeighedPaymentSortOrder("asc");
                                  } else if (weighedPaymentSortOrder === "asc") {
                                    setWeighedPaymentSortOrder("desc");
                                  } else {
                                    setWeighedPaymentSortOrder(null);
                                  }
                                }}
                              >
                                <ArrowUpDown className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Сортировка по оплате</p>
                            </TooltipContent>
                          </Tooltip>
                        </TableHead>
                        <TableHead>ФИО</TableHead>
                        <TableHead>Вес</TableHead>
                        <TableHead>Категория</TableHead>
                        <TableHead>Возрастная группа</TableHead>
                        <TableHead>Дисциплина</TableHead>
                        <TableHead>Дата регистрации</TableHead>
                        <TableHead>Оплата</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayedRegistrations.map((registration) => {
                        const disciplineDisplayName = registration.weightCategory.discipline.displayName === "Traditional Pankration"
                          ? "Традиционный панкратион"
                          : registration.weightCategory.discipline.displayName === "Classical Pankration"
                            ? "Классический панкратион"
                            : registration.weightCategory.discipline.displayName;

                        const isUnpaid = !registration.isPaid;

                        return (
                          <TableRow
                            key={registration.id}
                            className={isUnpaid ? "bg-orange-50 dark:bg-orange-950/20 hover:bg-orange-100 dark:hover:bg-orange-950/30" : ""}
                          >
                            <TableCell className="text-center w-[50px]">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEdit(registration)}
                                className="h-8 w-8"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </TableCell>
                            <TableCell className="font-medium">
                              {registration.participant.lastName} {registration.participant.firstName} {registration.participant.middleName || ""}
                            </TableCell>
                            <TableCell>{registration.participant.weight} кг</TableCell>
                            <TableCell>
                              {registration.weightCategory.label} кг
                              {registration.weightCategory.isOpen && " (открытая)"}
                            </TableCell>
                            <TableCell>{registration.weightCategory.ageGroup.name}</TableCell>
                            <TableCell>{disciplineDisplayName}</TableCell>
                            <TableCell>{formatDate(registration.registrationDate)}</TableCell>
                            <TableCell>
                              {registration.isPaid ? (
                                <span className="text-green-600 dark:text-green-400 font-medium">Оплачено</span>
                              ) : (
                                <span className="text-orange-600 dark:text-orange-400 font-medium">Не оплачено</span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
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
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Редактирование данных спортсмена</DialogTitle>
            <DialogDescription>
              Измените данные спортсмена и переопределите весовую категорию при необходимости
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-3 gap-4">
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
              <div>
                <Label htmlFor="editMiddleName" className="mb-1">Отчество</Label>
                <Input
                  id="editMiddleName"
                  value={editFormData.middleName}
                  onChange={(e) => setEditFormData({ ...editFormData, middleName: e.target.value })}
                  placeholder="Отчество"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label className="mb-1">Дата рождения *</Label>
                <DatePicker
                  date={editFormData.dateOfBirth}
                  onSelect={(date) => setEditFormData({ ...editFormData, dateOfBirth: date })}
                  placeholder="Выберите дату рождения"
                />
              </div>
              <div>
                <Label htmlFor="editWeight" className="mb-1">Вес (кг) *</Label>
                <Input
                  id="editWeight"
                  type="number"
                  step="1"
                  value={editFormData.weight}
                  onChange={(e) => setEditFormData({ ...editFormData, weight: e.target.value })}
                  placeholder="Вес в кг"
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
              <div>
                <Label htmlFor="editOrganization" className="mb-1">Организация</Label>
                <Input
                  id="editOrganization"
                  value={editFormData.organization}
                  onChange={(e) => setEditFormData({ ...editFormData, organization: e.target.value })}
                  placeholder="Название организации/клуба"
                />
              </div>
            </div>

            <Button
              onClick={handleFindEditCategory}
              disabled={findingEditCategory}
              className="w-full"
            >
              {findingEditCategory ? "Поиск категории..." : "Определить весовую категорию"}
            </Button>

            {editFoundCategory && (
              <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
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

          <DialogFooter className=" flex flex-row justify-between">
            <Button
              onClick={handleSaveEdit}
              disabled={!editFoundCategory || updatingParticipant || updatingRegistration}
            >
              {updatingParticipant || updatingRegistration ? "Сохранение..." : "Сохранить изменения"}
            </Button>
            <Button
              variant="destructive"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={deletingRegistration}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {deletingRegistration ? "Удаление..." : "Удалить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Модальное окно подтверждения удаления */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Подтверждение удаления</DialogTitle>
            <DialogDescription>
              Вы уверены, что хотите удалить запись о взвешивании для спортсмена{" "}
              {editingRegistration?.participant.lastName} {editingRegistration?.participant.firstName}?
              {editingRegistration?.participant.middleName && ` ${editingRegistration.participant.middleName}`}
              <br />
              <br />
              Если этот спортсмен был зарегистрирован на событие, он снова появится в списке зарегистрированных спортсменов.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={deletingRegistration}
            >
              Отмена
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteRegistration}
              disabled={deletingRegistration}
            >
              {deletingRegistration ? "Удаление..." : "Удалить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
