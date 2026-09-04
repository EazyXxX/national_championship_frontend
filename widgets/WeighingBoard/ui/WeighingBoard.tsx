"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import { BadgeCheck, FileWarning, Lock, Pencil, Search, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { notify } from "@/shared/ui/notify";
import {
  DISCIPLINES,
  findWeightCategory,
  createParticipant,
  updateParticipant,
  registerForCompetition,
  updateCompetitionRegistration,
  updateCompetitionRegistrationStatus,
  unregisterFromCompetition,
  useCompetitionRegistrations,
  type CompetitionRegistrationDto as CompetitionRegistration,
  type WeightCategoryDto as WeightCategory,
} from "@/entities/participant";
import {
  useEventRegistrations,
  useEvent,
  confirmEventWeighing,
  type EventRegistrationWithUser as EventRegistration,
} from "@/entities/event";
import { ApiError } from "@/shared/api/http";
import { getPublicProfile } from "@/entities/user";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { Loader } from "@/shared/ui/loader";
import { DatePicker } from "@/shared/ui/date-picker";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { Modal } from "@/shared/ui/modal";
import { BackToStagesLink } from "@/shared/ui/back-to-stages-link";

function isSamePersonAsCompetitionReg(
  eventReg: EventRegistration,
  compReg: CompetitionRegistration,
): boolean {
  const user = eventReg.user;
  if (!user) return false;

  const userEmail = user.email?.toLowerCase();
  const userName = user.name || "";
  const nameParts = userName.trim().split(/\s+/);
  const userLastName = nameParts[0] || "";
  const userFirstName = nameParts[1] || "";
  const userDateOfBirth = user.dateOfBirth;
  const participant = compReg.participant;

  if (userEmail && participant.email && participant.email.toLowerCase() === userEmail) {
    return true;
  }

  if (userDateOfBirth) {
    const userDob = new Date(userDateOfBirth).toISOString().split("T")[0];
    const participantDob = new Date(participant.dateOfBirth).toISOString().split("T")[0];

    if (
      participant.lastName.toLowerCase() === userLastName.toLowerCase() &&
      participant.firstName.toLowerCase() === userFirstName.toLowerCase() &&
      participantDob === userDob
    ) {
      return true;
    }
  }

  return false;
}

function FieldError({ message }: { message?: string }) {
  return (
    <p
      role="alert"
      aria-live="polite"
      className="mt-1 min-h-[1rem] text-xs leading-tight text-red-600 dark:text-red-400"
    >
      {message || "\u00A0"}
    </p>
  );
}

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
  const [searchQuery, setSearchQuery] = useState("");
  const [allRegistrationsSearchQuery, setAllRegistrationsSearchQuery] = useState("");
  const [visibleAllRegistrationsCount, setVisibleAllRegistrationsCount] = useState(10);
  const [visibleRegistrationsCount, setVisibleRegistrationsCount] = useState(10);
  const allRegistrationsScrollRef = useRef<HTMLDivElement>(null);
  const registrationsScrollRef = useRef<HTMLDivElement>(null);
  type FormErrors = Partial<Record<
    "firstName" | "lastName" | "middleName" | "dateOfBirth" | "gender" | "weight" | "disciplineName" | "organization",
    string
  >>;

  const [validationErrors, setValidationErrors] = useState<FormErrors>({});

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
  const [editErrors, setEditErrors] = useState<FormErrors>({});
  const [editFoundCategory, setEditFoundCategory] = useState<WeightCategory | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editInitialSnapshot, setEditInitialSnapshot] = useState<string | null>(null);

  /** userId -> has identity document; undefined = unknown yet */
  const [idDocStatus, setIdDocStatus] = useState<Record<string, boolean | undefined>>({});
  const [blockedByDoc, setBlockedByDoc] = useState<EventRegistration | null>(null);

  const [findingCategory, setFindingCategory] = useState(false);
  const [findingEditCategory, setFindingEditCategory] = useState(false);
  const [creatingParticipant, setCreatingParticipant] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [updatingParticipant, setUpdatingParticipant] = useState(false);
  const [updatingRegistration, setUpdatingRegistration] = useState(false);
  const [deletingRegistration, setDeletingRegistration] = useState(false);
  const [isConfirmWeighingOpen, setIsConfirmWeighingOpen] = useState(false);
  const [isRevokeWeighingOpen, setIsRevokeWeighingOpen] = useState(false);

  const { data: eventData } = useEvent(eventId);
  const weighingConfirmed = eventData?.weighingConfirmed ?? false;
  const setupLocked = Boolean(eventData?.hasBrackets || eventData?.isOver);

  const getErrorMessage = (error: unknown) =>
    error instanceof ApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : "Неизвестная ошибка";

  const {
    data: registrations,
    loading: registrationsLoading,
    refetch: registrationsRefetch,
  } = useCompetitionRegistrations(eventId);

  const {
    data: eventRegistrations,
    loading: eventRegistrationsLoading,
    refetch: eventRegistrationsRefetch,
  } = useEventRegistrations(eventId);

  // Проверка документа, удостоверяющего личность: без него спортсмен
  // к взвешиванию не допускается.
  useEffect(() => {
    if (!eventRegistrations) return;
    let cancelled = false;
    const pending = eventRegistrations.filter(
      (registration) => idDocStatus[registration.user.id] === undefined,
    );
    if (pending.length === 0) return;
    void Promise.all(
      pending.map(async (registration) => {
        try {
          const profile = await getPublicProfile(registration.user.id);
          return [registration.user.id, Boolean(profile.idDoc)] as const;
        } catch {
          // Не блокируем спортсмена, если профиль не удалось получить.
          return [registration.user.id, undefined] as const;
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      setIdDocStatus((prev) => {
        const next = { ...prev };
        for (const [userId, hasDoc] of results) next[userId] = hasDoc;
        return next;
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventRegistrations]);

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

  const validateWeighingForm = (data: typeof formData): FormErrors => {
    const errors: FormErrors = {};
    if (!data.lastName.trim()) errors.lastName = "Укажите фамилию";
    if (!data.firstName.trim()) errors.firstName = "Укажите имя";
    if (!data.middleName.trim()) errors.middleName = "Укажите отчество";
    if (!data.dateOfBirth) {
      errors.dateOfBirth = "Выберите дату рождения";
    } else {
      const age = calculateAge(data.dateOfBirth);
      if (age <= 0) errors.dateOfBirth = "Некорректная дата рождения";
    }
    if (!data.gender) errors.gender = "Выберите пол";
    if (!data.weight) {
      errors.weight = "Укажите вес";
    } else {
      const w = parseFloat(data.weight);
      if (Number.isNaN(w) || w <= 0) errors.weight = "Вес должен быть положительным числом";
    }
    if (!data.disciplineName) errors.disciplineName = "Выберите дисциплину";
    return errors;
  };

  const filteredRegistrations = useMemo(() => {
    if (!registrations) return [];

    let filtered = registrations;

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

    return filtered;
  }, [registrations, searchQuery]);

  const filteredAllRegistrations = useMemo(() => {
    if (!eventRegistrations) return [];

    let filtered = eventRegistrations;

    if (registrations) {
      filtered = filtered.filter((eventReg) => {
        const isAlreadyWeighed = registrations.some((compReg) =>
          isSamePersonAsCompetitionReg(eventReg, compReg),
        );
        return !isAlreadyWeighed;
      });
    }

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

    return filtered;
  }, [eventRegistrations, registrations, allRegistrationsSearchQuery]);

  const displayedAllRegistrations = useMemo(() => {
    return filteredAllRegistrations.slice(0, visibleAllRegistrationsCount);
  }, [filteredAllRegistrations, visibleAllRegistrationsCount]);

  const displayedRegistrations = useMemo(() => {
    return filteredRegistrations;
  }, [filteredRegistrations]);

  const handleFindCategory = async () => {
    const errors = validateWeighingForm(formData);

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      notify.error("Заполните обязательные поля");
      return;
    }

    setValidationErrors({});
    setFindingCategory(true);

    try {
      const category = await findWeightCategory({
        age: calculateAge(formData.dateOfBirth),
        weight: parseFloat(formData.weight),
        gender: formData.gender,
        disciplineName: formData.disciplineName,
      });

      if (category) {
        setFoundCategory(category);
        setValidationErrors({});
        notify.success("Весовая категория найдена");
      } else {
        setFoundCategory(null);
        notify.error("Подходящая весовая категория не найдена");
      }
    } catch (error: unknown) {
      notify.error("Ошибка при поиске категории: " + getErrorMessage(error));
    } finally {
      setFindingCategory(false);
    }
  };

  const handleSubmit = async () => {
    if (!foundCategory) {
      notify.error("Сначала найдите весовую категорию");
      return;
    }

    setCreatingParticipant(true);
    setRegistering(true);

    try {
      const participant = await createParticipant({
        firstName: formData.firstName,
        lastName: formData.lastName,
        middleName: formData.middleName,
        dateOfBirth: formData.dateOfBirth ? formData.dateOfBirth.toISOString() : new Date().toISOString(),
        gender: formData.gender,
        weight: parseFloat(formData.weight),
        organization: formData.organization || null,
      });

      if (!participant?.id) {
        throw new Error("Не удалось создать участника");
      }

      const competitionReg = await registerForCompetition({
        participantId: participant.id,
        eventId,
        weightCategoryId: foundCategory.id,
      });

      await updateCompetitionRegistrationStatus(competitionReg.id, "APPROVED");

      notify.success("Спортсмен взвешен и зарегистрирован");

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

      await registrationsRefetch();
    } catch (error: unknown) {
      notify.error("Ошибка при регистрации: " + getErrorMessage(error));
    } finally {
      setCreatingParticipant(false);
      setRegistering(false);
    }
  };

  function serializeEditState(
    form: {
      firstName: string;
      lastName: string;
      middleName: string;
      dateOfBirth: Date | undefined;
      gender: string;
      weight: string;
      organization: string;
      disciplineName: string;
    },
    categoryId: string | null,
  ): string {
    return JSON.stringify({
      firstName: form.firstName,
      lastName: form.lastName,
      middleName: form.middleName,
      dateOfBirth: form.dateOfBirth ? form.dateOfBirth.toISOString() : null,
      gender: form.gender,
      weight: form.weight,
      organization: form.organization,
      disciplineName: form.disciplineName,
      categoryId,
    });
  }

  const isEditDirty =
    editInitialSnapshot !== null &&
    serializeEditState(editFormData, editFoundCategory?.id ?? null) !==
      editInitialSnapshot;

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

    const initialForm = {
      firstName: participant.firstName,
      lastName: participant.lastName,
      middleName: participant.middleName || "",
      dateOfBirth: dateOfBirth,
      gender: participant.gender,
      weight: participant.weight.toString(),
      organization: participant.organization || "",
      disciplineName: disciplineName,
    };
    setEditFormData(initialForm);
    setEditFoundCategory(registration.weightCategory);
    setEditInitialSnapshot(serializeEditState(initialForm, registration.weightCategory.id));
    setEditErrors({});
  };

  const handleDeleteRegistration = async () => {
    if (!editingRegistration) return;

    setDeletingRegistration(true);
    try {
      await unregisterFromCompetition(editingRegistration.id);

      notify.success("Запись о взвешивании удалена");
      setEditingRegistration(null);
      setEditFoundCategory(null);
      setEditInitialSnapshot(null);
      setShowDeleteConfirm(false);

      await registrationsRefetch();
      await eventRegistrationsRefetch();
    } catch (error: unknown) {
      notify.error("Ошибка при удалении: " + getErrorMessage(error));
    } finally {
      setDeletingRegistration(false);
    }
  };

  const handleFindEditCategory = async () => {
    const errors = validateWeighingForm(editFormData);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      notify.error("Заполните обязательные поля");
      return;
    }
    setEditErrors({});

    setFindingEditCategory(true);
    try {
      const category = await findWeightCategory({
        age: calculateAge(editFormData.dateOfBirth),
        weight: parseFloat(editFormData.weight),
        gender: editFormData.gender,
        disciplineName: editFormData.disciplineName,
      });

      if (category) {
        setEditFoundCategory(category);
        notify.success("Весовая категория найдена");
      } else {
        setEditFoundCategory(null);
        notify.error("Подходящая весовая категория не найдена");
      }
    } catch (error: unknown) {
      notify.error("Ошибка при поиске категории: " + getErrorMessage(error));
    } finally {
      setFindingEditCategory(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingRegistration || !editFoundCategory) {
      notify.error("Сначала найдите весовую категорию");
      return;
    }

    const errors = validateWeighingForm(editFormData);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      notify.error("Заполните обязательные поля");
      return;
    }
    setEditErrors({});

    setUpdatingParticipant(true);
    setUpdatingRegistration(true);

    try {
      await updateParticipant(editingRegistration.participant.id, {
        firstName: editFormData.firstName,
        lastName: editFormData.lastName,
        middleName: editFormData.middleName || null,
        dateOfBirth: editFormData.dateOfBirth ? editFormData.dateOfBirth.toISOString() : new Date().toISOString(),
        gender: editFormData.gender,
        weight: parseFloat(editFormData.weight),
        organization: editFormData.organization || null,
      });

      if (editFoundCategory.id !== editingRegistration.weightCategory.id) {
        await updateCompetitionRegistration(editingRegistration.id, {
          weightCategoryId: editFoundCategory.id,
        });
      }

      notify.success("Данные спортсмена обновлены");
      setEditingRegistration(null);
      setEditFoundCategory(null);
      setEditInitialSnapshot(null);

      await registrationsRefetch();
    } catch (error: unknown) {
      notify.error("Ошибка при обновлении: " + getErrorMessage(error));
    } finally {
      setUpdatingParticipant(false);
      setUpdatingRegistration(false);
    }
  };

  const fillFormFromRegistration = (registration: EventRegistration) => {
    const user = registration.user;
    if (!user) return;

    const userName = user.name || "";
    const nameParts = userName.trim().split(/\s+/);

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

    let dateOfBirthDate: Date | undefined = undefined;
    if (user.dateOfBirth) {
      dateOfBirthDate = new Date(user.dateOfBirth);
    }

    setFormData({
      ...formData,
      lastName,
      firstName,
      middleName,
      dateOfBirth: dateOfBirthDate,
      organization: user.organization || "",
      gender: user.gender || "",
    });

    notify.success("Данные пользователя перенесены в форму");
  };

  const handleSelectRegisteredUser = (registration: EventRegistration) => {
    const user = registration.user;
    if (!user) return;
    if (setupLocked) {
      notify.error("Сетки уже сформированы. Изменить взвешивание нельзя.");
      return;
    }
    if (idDocStatus[user.id] === false) {
      setBlockedByDoc(registration);
      return;
    }
    fillFormFromRegistration(registration);
  };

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

  useEffect(() => {
    setVisibleAllRegistrationsCount(10);
  }, [allRegistrationsSearchQuery]);

  useEffect(() => {
    setVisibleRegistrationsCount(10);
  }, [searchQuery]);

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

  const totalEventRegistrations = eventRegistrations?.length || 0;
  const totalWeighed = registrations?.length || 0;
  const allWeighed = totalEventRegistrations > 0 && totalWeighed >= totalEventRegistrations;

  const handleConfirmWeighing = async () => {
    try {
      await confirmEventWeighing(eventId, true);
      setIsConfirmWeighingOpen(false);
      notify.success("Взвешивание подтверждено — сетки можно формировать");
    } catch (error) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : "Ошибка подтверждения взвешивания",
      );
    }
  };

  const handleRevokeWeighing = async () => {
    try {
      await confirmEventWeighing(eventId, false);
      setIsRevokeWeighingOpen(false);
      notify.success("Подтверждение взвешивания отменено");
    } catch (error) {
      notify.error(
        error instanceof ApiError
          ? error.message
          : "Ошибка отмены подтверждения",
      );
    }
  };

  return (
    <div className="w-full">
      <h1 className="text-2xl font-bold sm:text-3xl">Взвешивание спортсменов</h1>
      <BackToStagesLink eventId={eventId} />
      <p className="mb-6 mt-2 max-w-5xl text-sm text-muted-foreground">
        Нажмите на спортсмена в списке «Зарегистрированные», заполните вес и
        определите категорию. Пока сетки не сформированы, данные можно менять.
      </p>

      {setupLocked ? (
        <p className="mb-4 flex max-w-5xl items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Сетки уже сформированы — добавлять и менять результаты взвешивания
            нельзя.
          </span>
        </p>
      ) : null}

      <div className="mb-6 flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {allWeighed ? (
            <>Все спортсмены взвешены ({totalWeighed} из {totalEventRegistrations})</>
          ) : (
            <>
              Взвешено {totalWeighed} из {totalEventRegistrations}
              {weighingConfirmed ? " · подтверждено вручную" : ""}
            </>
          )}
        </p>
        {weighingConfirmed ? (
          <Button
            type="button"
            variant="sameOutline"
            size="sm"
            onClick={() => setIsRevokeWeighingOpen(true)}
            disabled={setupLocked}
            className="border-amber-500/40 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
          >
            <Undo2 className="mr-1.5 h-4 w-4" />
            Отменить подтверждение
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={() => setIsConfirmWeighingOpen(true)}
            disabled={allWeighed || setupLocked}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
            title={
              setupLocked
                ? "Сетки уже сформированы"
                : allWeighed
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="min-w-0">
              <Label htmlFor="lastName" className="mb-1" required invalid={Boolean(validationErrors.lastName)}>Фамилия</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => {
                  setFormData({ ...formData, lastName: e.target.value });
                  setValidationErrors({ ...validationErrors, lastName: undefined });
                }}
                placeholder="Фамилия"
                aria-invalid={Boolean(validationErrors.lastName)}
                className={validationErrors.lastName ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              <FieldError message={validationErrors.lastName} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="firstName" className="mb-1" required invalid={Boolean(validationErrors.firstName)}>Имя</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => {
                  setFormData({ ...formData, firstName: e.target.value });
                  setValidationErrors({ ...validationErrors, firstName: undefined });
                }}
                placeholder="Имя"
                aria-invalid={Boolean(validationErrors.firstName)}
                className={validationErrors.firstName ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              <FieldError message={validationErrors.firstName} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="middleName" className="mb-1" required invalid={Boolean(validationErrors.middleName)}>Отчество</Label>
              <Input
                id="middleName"
                value={formData.middleName}
                onChange={(e) => {
                  setFormData({ ...formData, middleName: e.target.value });
                  setValidationErrors({ ...validationErrors, middleName: undefined });
                }}
                placeholder="Отчество"
                aria-invalid={Boolean(validationErrors.middleName)}
                className={validationErrors.middleName ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              <FieldError message={validationErrors.middleName} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="min-w-0">
              <Label className="mb-1" required invalid={Boolean(validationErrors.dateOfBirth)}>Дата рождения</Label>
              <DatePicker
                date={formData.dateOfBirth}
                onSelect={(date) => {
                  setFormData({ ...formData, dateOfBirth: date });
                  setValidationErrors({ ...validationErrors, dateOfBirth: undefined });
                }}
                placeholder="Дата рождения"
                error={Boolean(validationErrors.dateOfBirth)}
              />
              <FieldError message={validationErrors.dateOfBirth} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="weight" className="mb-1" required invalid={Boolean(validationErrors.weight)}>Вес (кг)</Label>
              <Input
                id="weight"
                type="number"
                step="1"
                value={formData.weight}
                onChange={(e) => {
                  setFormData({ ...formData, weight: e.target.value });
                  setValidationErrors({ ...validationErrors, weight: undefined });
                }}
                placeholder="Вес в кг"
                aria-invalid={Boolean(validationErrors.weight)}
                className={validationErrors.weight ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              <FieldError message={validationErrors.weight} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="gender" className="mb-1" required invalid={Boolean(validationErrors.gender)}>Пол</Label>
              <Select
                value={formData.gender}
                onValueChange={(value) => {
                  setFormData({ ...formData, gender: value });
                  setValidationErrors({ ...validationErrors, gender: undefined });
                }}
              >
                <SelectTrigger className={`w-full min-w-0 ${validationErrors.gender ? "border-red-500 focus:ring-red-500" : ""}`}>
                  <SelectValue placeholder="Выберите пол" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Мужской</SelectItem>
                  <SelectItem value="FEMALE">Женский</SelectItem>
                </SelectContent>
              </Select>
              <FieldError message={validationErrors.gender} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="min-w-0">
              <Label htmlFor="discipline" className="mb-1" required invalid={Boolean(validationErrors.disciplineName)}>Дисциплина</Label>
              <Select
                value={formData.disciplineName}
                onValueChange={(value) => {
                  setFormData({ ...formData, disciplineName: value });
                  setValidationErrors({ ...validationErrors, disciplineName: undefined });
                }}
              >
                <SelectTrigger className={`w-full min-w-0 ${validationErrors.disciplineName ? "border-red-500 focus:ring-red-500" : ""}`}>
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
              <FieldError message={validationErrors.disciplineName} />
            </div>
            <div className="min-w-0 sm:col-span-2">
              <Label htmlFor="organization" className="mb-1">Организация</Label>
              <Input
                id="organization"
                value={formData.organization}
                onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                placeholder="Название организации/клуба"
              />
              <FieldError message={validationErrors.organization} />
            </div>
          </div>

          <Button
            onClick={handleFindCategory}
            disabled={findingCategory}
            className="w-full"
          >
            {findingCategory ? "Поиск категории..." : "Определить весовую категорию"}
          </Button>

          {foundCategory && (
            <div className="mt-2 rounded-lg border border-amber-300/60 bg-amber-50/70 p-3 dark:border-amber-700/50 dark:bg-amber-900/20">
              <p className="mb-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                Найдена весовая категория
              </p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-foreground">Категория</dt>
                  <dd className="font-medium">
                    {foundCategory.label} кг
                    {foundCategory.isOpen && (
                      <span className="ml-1 text-xs text-muted-foreground">(открытая)</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Возрастная группа</dt>
                  <dd className="font-medium">{foundCategory.ageGroup.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Дисциплина</dt>
                  <dd className="font-medium">
                    {foundCategory.discipline.displayName === "Traditional Pankration"
                      ? "Традиционный панкратион"
                      : foundCategory.discipline.displayName === "Classical Pankration"
                        ? "Классический панкратион"
                        : foundCategory.discipline.displayName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Пол</dt>
                  <dd className="font-medium">
                    {foundCategory.gender === "MALE" ? "Мужской" : "Женский"}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          <Button
            onClick={handleSubmit}
            disabled={!foundCategory || creatingParticipant || registering || setupLocked}
            className="w-full mt-4"
            variant="default"
          >
            {creatingParticipant || registering
              ? "Регистрация..."
              : "Зарегистрировать спортсмена"}
          </Button>
        </CardContent>
      </Card>

      <Card className="mt-8 w-full max-w-5xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Зарегистрированные спортсмены</CardTitle>
            {eventRegistrations && eventRegistrations.length > 0 && (
              <span className="text-sm text-gray-500">
                {filteredAllRegistrations.length} из {eventRegistrations.length}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {eventRegistrationsLoading ? (
            <div className="flex justify-center py-4">
              <Loader size="md" label="Загрузка..." />
            </div>
          ) : eventRegistrations && eventRegistrations.length > 0 ? (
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
                    <TableHeader className="sticky top-0 z-10 bg-background">
                      <TableRow>
                        <TableHead>Имя</TableHead>
                        <TableHead>Документ</TableHead>
                        <TableHead>Оплата</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayedAllRegistrations.map((registration) => {
                        const isPaid = registration.isPaid;
                        const hasDoc = idDocStatus[registration.user.id];
                        return (
                          <TableRow
                            key={registration.id}
                            className="cursor-pointer"
                            onClick={() => handleSelectRegisteredUser(registration)}
                          >
                            <TableCell className="whitespace-normal font-medium">
                              {registration.user.name || "Без имени"}
                            </TableCell>
                            <TableCell>
                              {hasDoc === true ? (
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  Загружен
                                </span>
                              ) : hasDoc === false ? (
                                <span className="text-amber-600 dark:text-amber-400">
                                  Не загружен
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {isPaid ? (
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  Оплачено
                                </span>
                              ) : (
                                <span className="text-amber-600 dark:text-amber-400">
                                  Не оплачено
                                </span>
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

      <Card className="mt-8 w-full max-w-5xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Взвешенные спортсмены</CardTitle>
            {registrations && registrations.length > 0 && (
              <span className="text-sm text-gray-500">
                {filteredRegistrations.length} из {registrations.length}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {registrationsLoading ? (
            <div className="flex justify-center py-4">
              <Loader size="md" label="Загрузка..." />
            </div>
          ) : registrations && registrations.length > 0 ? (
            <>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  type="text"
                  placeholder="Поиск по имени..."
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
                    <TableHeader className="sticky top-0 z-10 bg-background">
                      <TableRow>
                        <TableHead>ФИО</TableHead>
                        <TableHead>Вес</TableHead>
                        <TableHead>Категория</TableHead>
                        <TableHead className="text-right"> </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayedRegistrations.map((registration) => {
                        const disciplineDisplayName = registration.weightCategory.discipline.displayName === "Traditional Pankration"
                          ? "Традиционный панкратион"
                          : registration.weightCategory.discipline.displayName === "Classical Pankration"
                            ? "Классический панкратион"
                            : registration.weightCategory.discipline.displayName;

                        return (
                          <TableRow key={registration.id}>
                            <TableCell className="whitespace-normal font-medium">
                              {registration.participant.lastName} {registration.participant.firstName} {registration.participant.middleName || ""}
                            </TableCell>
                            <TableCell>{registration.participant.weight} кг</TableCell>
                            <TableCell className="whitespace-normal">
                              {registration.weightCategory.label} кг
                              {registration.weightCategory.isOpen ? " · открытая" : ""}
                              {registration.weightCategory.ageGroup.name
                                ? ` · ${registration.weightCategory.ageGroup.name}`
                                : ""}
                              {disciplineDisplayName
                                ? ` · ${disciplineDisplayName}`
                                : ""}
                            </TableCell>
                            <TableCell className="w-10 text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleEdit(registration)}
                                disabled={setupLocked}
                                aria-label="Изменить"
                                title="Изменить"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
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

      <Modal
        open={!!editingRegistration}
        onOpenChange={(open) => {
          if (!open) {
            setEditingRegistration(null);
            setEditInitialSnapshot(null);
            setEditErrors({});
            setEditFoundCategory(null);
          }
        }}
        title={
          <span className="text-2xl font-semibold tracking-tight">
            Редактирование данных спортсмена
          </span>
        }
        description="Измените данные спортсмена и переопределите весовую категорию при необходимости"
        contentClassName="max-w-[calc(100%-2rem)] sm:max-w-5xl sm:max-h-none!"
        footer={
          <div className="flex w-full flex-row justify-end gap-2">
            <Button
              variant="destructive"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={deletingRegistration}
            >
              <Trash2 className="h-4 w-4" />
              {deletingRegistration ? "Удаление..." : "Удалить"}
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={
                !editFoundCategory ||
                !isEditDirty ||
                updatingParticipant ||
                updatingRegistration
              }
            >
              {updatingParticipant || updatingRegistration ? "Сохранение..." : "Сохранить"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="min-w-0">
              <Label htmlFor="editLastName" className="mb-1" required invalid={Boolean(editErrors.lastName)}>Фамилия</Label>
              <Input
                id="editLastName"
                value={editFormData.lastName}
                onChange={(e) => {
                  setEditFormData({ ...editFormData, lastName: e.target.value });
                  setEditErrors({ ...editErrors, lastName: undefined });
                }}
                placeholder="Фамилия"
                aria-invalid={Boolean(editErrors.lastName)}
                className={editErrors.lastName ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              <FieldError message={editErrors.lastName} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="editFirstName" className="mb-1" required invalid={Boolean(editErrors.firstName)}>Имя</Label>
              <Input
                id="editFirstName"
                value={editFormData.firstName}
                onChange={(e) => {
                  setEditFormData({ ...editFormData, firstName: e.target.value });
                  setEditErrors({ ...editErrors, firstName: undefined });
                }}
                placeholder="Имя"
                aria-invalid={Boolean(editErrors.firstName)}
                className={editErrors.firstName ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              <FieldError message={editErrors.firstName} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="editMiddleName" className="mb-1" required invalid={Boolean(editErrors.middleName)}>Отчество</Label>
              <Input
                id="editMiddleName"
                value={editFormData.middleName}
                onChange={(e) => {
                  setEditFormData({ ...editFormData, middleName: e.target.value });
                  setEditErrors({ ...editErrors, middleName: undefined });
                }}
                placeholder="Отчество"
                aria-invalid={Boolean(editErrors.middleName)}
                className={editErrors.middleName ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              <FieldError message={editErrors.middleName} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="min-w-0">
              <Label className="mb-1" required invalid={Boolean(editErrors.dateOfBirth)}>Дата рождения</Label>
              <DatePicker
                date={editFormData.dateOfBirth}
                onSelect={(date) => {
                  setEditFormData({ ...editFormData, dateOfBirth: date });
                  setEditErrors({ ...editErrors, dateOfBirth: undefined });
                }}
                placeholder="Выберите дату рождения"
                error={Boolean(editErrors.dateOfBirth)}
              />
              <FieldError message={editErrors.dateOfBirth} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="editWeight" className="mb-1" required invalid={Boolean(editErrors.weight)}>Вес (кг)</Label>
              <Input
                id="editWeight"
                type="number"
                step="1"
                value={editFormData.weight}
                onChange={(e) => {
                  setEditFormData({ ...editFormData, weight: e.target.value });
                  setEditErrors({ ...editErrors, weight: undefined });
                }}
                placeholder="Вес в кг"
                aria-invalid={Boolean(editErrors.weight)}
                className={editErrors.weight ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              <FieldError message={editErrors.weight} />
            </div>
            <div className="min-w-0">
              <Label htmlFor="editGender" className="mb-1" required invalid={Boolean(editErrors.gender)}>Пол</Label>
              <Select
                value={editFormData.gender}
                onValueChange={(value) => {
                  setEditFormData({ ...editFormData, gender: value });
                  setEditErrors({ ...editErrors, gender: undefined });
                }}
              >
                <SelectTrigger className={`w-full min-w-0 ${editErrors.gender ? "border-red-500 focus:ring-red-500" : ""}`}>
                  <SelectValue placeholder="Выберите пол" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Мужской</SelectItem>
                  <SelectItem value="FEMALE">Женский</SelectItem>
                </SelectContent>
              </Select>
              <FieldError message={editErrors.gender} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="min-w-0">
              <Label htmlFor="editDiscipline" className="mb-1" required invalid={Boolean(editErrors.disciplineName)}>Дисциплина</Label>
              <Select
                value={editFormData.disciplineName}
                onValueChange={(value) => {
                  setEditFormData({ ...editFormData, disciplineName: value });
                  setEditErrors({ ...editErrors, disciplineName: undefined });
                }}
              >
                <SelectTrigger className={`w-full min-w-0 ${editErrors.disciplineName ? "border-red-500 focus:ring-red-500" : ""}`}>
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
              <FieldError message={editErrors.disciplineName} />
            </div>
            <div className="min-w-0 sm:col-span-2">
              <Label htmlFor="editOrganization" className="mb-1">Организация</Label>
              <Input
                id="editOrganization"
                value={editFormData.organization}
                onChange={(e) => setEditFormData({ ...editFormData, organization: e.target.value })}
                placeholder="Название организации/клуба"
              />
              <FieldError message={editErrors.organization} />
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
            <div className="mt-2 rounded-lg border border-amber-300/60 bg-amber-50/70 p-3 dark:border-amber-700/50 dark:bg-amber-900/20">
              <p className="mb-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                Найдена весовая категория
              </p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-foreground">Категория</dt>
                  <dd className="font-medium">
                    {editFoundCategory.label} кг
                    {editFoundCategory.isOpen && (
                      <span className="ml-1 text-xs text-muted-foreground">(открытая)</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Возрастная группа</dt>
                  <dd className="font-medium">{editFoundCategory.ageGroup.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Дисциплина</dt>
                  <dd className="font-medium">
                    {editFoundCategory.discipline.displayName === "Traditional Pankration"
                      ? "Традиционный панкратион"
                      : editFoundCategory.discipline.displayName === "Classical Pankration"
                        ? "Классический панкратион"
                        : editFoundCategory.discipline.displayName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Пол</dt>
                  <dd className="font-medium">
                    {editFoundCategory.gender === "MALE" ? "Мужской" : "Женский"}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Подтверждение удаления"
        description={
          <>
            Вы уверены, что хотите удалить запись о взвешивании для спортсмена{" "}
            {editingRegistration?.participant.lastName} {editingRegistration?.participant.firstName}
            {editingRegistration?.participant.middleName &&
              ` ${editingRegistration.participant.middleName}`}
            ?
            <br />
            <br />
            Если этот спортсмен был зарегистрирован на событие, он снова появится в списке
            зарегистрированных спортсменов.
          </>
        }
        confirmLabel="Удалить"
        confirmPendingLabel="Удаление..."
        pending={deletingRegistration}
        variant="destructive"
        onConfirm={() => void handleDeleteRegistration()}
      />

      <ConfirmModal
        open={!!blockedByDoc}
        onOpenChange={(open) => {
          if (!open) setBlockedByDoc(null);
        }}
        title="Документ не загружен"
        cancelLabel="Отмена"
        confirmLabel="Продолжить"
        onConfirm={() => {
          if (blockedByDoc) fillFormFromRegistration(blockedByDoc);
          setBlockedByDoc(null);
        }}
        onCancel={() => setBlockedByDoc(null)}
      >
        <div className="flex items-start gap-2 text-sm leading-relaxed">
          <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            У спортсмена{" "}
            <span className="font-bold text-foreground">
              {blockedByDoc?.user.name || "Без имени"}
            </span>{" "}
            не загружен документ. Попросите загрузить его в личном кабинете.
          </p>
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={isConfirmWeighingOpen}
        onOpenChange={setIsConfirmWeighingOpen}
        title="Подтверждение взвешивания"
        description="Используйте, если нужно разрешить формирование сеток до того, как взвешены все участники."
        confirmLabel="Подтвердить"
        onConfirm={handleConfirmWeighing}
      >
        <div className="space-y-2 text-sm text-muted-foreground">
          <p className="text-foreground">
            Вы подтверждаете, что взвешивание проведено и результаты
            зафиксированы.
          </p>
          <p>
            В сетки попадут только взвешенные спортсмены ({totalWeighed} из{" "}
            {totalEventRegistrations}). Подтверждение можно отменить здесь же
            на странице взвешивания, пока сетки не сформированы.
          </p>
        </div>
      </ConfirmModal>

      <ConfirmModal
        open={isRevokeWeighingOpen}
        onOpenChange={setIsRevokeWeighingOpen}
        title="Отменить подтверждение взвешивания?"
        description="Формирование сеток снова станет недоступным, пока все спортсмены не будут взвешены или подтверждение не будет выставлено заново."
        confirmLabel="Отменить подтверждение"
        onConfirm={handleRevokeWeighing}
        variant="destructive"
      />
    </div>
  );
}
