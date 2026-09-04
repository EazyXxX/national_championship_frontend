"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Undo2 } from "lucide-react";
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
  type EventRegistrationWithUser as EventRegistration,
} from "@/entities/event";
import { ApiError } from "@/shared/api/http";
import { getPublicProfile } from "@/entities/user";
import { formatDate } from "@/shared/lib/date/formatDate";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";
import { Search, Edit, ArrowUpDown, Check, Trash2, FileCheck2, FileWarning, Ban } from "lucide-react";
import { Loader } from "@/shared/ui/loader";
import { DatePicker } from "@/shared/ui/date-picker";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { Modal } from "@/shared/ui/modal";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { confirmEventWeighing } from "@/entities/event";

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
  const [paymentSortOrder, setPaymentSortOrder] = useState<"asc" | "desc" | null>(null);
  const [weighedPaymentSortOrder, setWeighedPaymentSortOrder] = useState<"asc" | "desc" | null>(null);
  const [visibleAllRegistrationsCount, setVisibleAllRegistrationsCount] = useState(10);
  const [visibleRegistrationsCount, setVisibleRegistrationsCount] = useState(10);
  const allRegistrationsScrollRef = useRef<HTMLDivElement>(null);
  const registrationsScrollRef = useRef<HTMLDivElement>(null);
  const [validationErrors, setValidationErrors] = useState<{
    firstName?: boolean;
    lastName?: boolean;
    middleName?: boolean;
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
  }, [registrations, searchQuery, weighedPaymentSortOrder]);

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

    if (paymentSortOrder) {
      filtered = [...filtered].sort((firstRegistration, secondRegistration) => {
        const firstPaid = firstRegistration.isPaid;
        const secondPaid = secondRegistration.isPaid;

        if (paymentSortOrder === "asc") {
          return firstPaid === secondPaid ? 0 : firstPaid ? 1 : -1;
        } else {
          return firstPaid === secondPaid ? 0 : firstPaid ? -1 : 1;
        }
      });
    }

    return filtered;
  }, [eventRegistrations, registrations, allRegistrationsSearchQuery, paymentSortOrder]);

  const displayedAllRegistrations = useMemo(() => {
    return filteredAllRegistrations.slice(0, visibleAllRegistrationsCount);
  }, [filteredAllRegistrations, visibleAllRegistrationsCount]);

  const displayedRegistrations = useMemo(() => {
    return filteredRegistrations;
  }, [filteredRegistrations]);

  const handleFindCategory = async () => {
    const errors: typeof validationErrors = {};
    if (!formData.firstName) errors.firstName = true;
    if (!formData.lastName) errors.lastName = true;
    if (!formData.middleName) errors.middleName = true;
    if (!formData.dateOfBirth) errors.dateOfBirth = true;
    if (!formData.gender) errors.gender = true;
    if (!formData.weight) errors.weight = true;
    if (!formData.disciplineName) errors.disciplineName = true;

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      notify.error("Заполните все обязательные поля");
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

    setEditFoundCategory(registration.weightCategory);
  };

  const handleDeleteRegistration = async () => {
    if (!editingRegistration) return;

    setDeletingRegistration(true);
    try {
      await unregisterFromCompetition(editingRegistration.id);

      notify.success("Запись о взвешивании удалена");
      setEditingRegistration(null);
      setEditFoundCategory(null);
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
    if (
      !editFormData.firstName ||
      !editFormData.lastName ||
      !editFormData.middleName ||
      !editFormData.dateOfBirth ||
      !editFormData.gender ||
      !editFormData.weight ||
      !editFormData.disciplineName
    ) {
      notify.error("Заполните все обязательные поля");
      return;
    }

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

      await registrationsRefetch();
    } catch (error: unknown) {
      notify.error("Ошибка при обновлении: " + getErrorMessage(error));
    } finally {
      setUpdatingParticipant(false);
      setUpdatingRegistration(false);
    }
  };

  const handleSelectRegisteredUser = (registration: EventRegistration) => {
    const user = registration.user;
    if (!user) return;

    // Спортсмен без документа, удостоверяющего личность, не допускается
    // к взвешиванию — сначала документ должен быть загружен в системе.
    if (idDocStatus[user.id] === false) {
      setBlockedByDoc(registration);
      return;
    }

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
  }, [allRegistrationsSearchQuery, paymentSortOrder]);

  useEffect(() => {
    setVisibleRegistrationsCount(10);
  }, [searchQuery, weighedPaymentSortOrder]);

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
    <div className="mx-auto w-fit">
      <h1 className="text-2xl font-bold sm:text-3xl">Взвешивание спортсменов</h1>
      {eventData?.title ? (
        <p className="mb-4 mt-2 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{eventData.title}</span>
          <span className="mx-2 text-foreground/30">|</span>
          <Link
            href={`/admin/${eventId}`}
            className="inline-flex items-center gap-1 text-[var(--main-blue)] underline-offset-2 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            К этапам соревнования
          </Link>
        </p>
      ) : null}
      <p className="mb-6 max-w-5xl text-sm text-muted-foreground">
        Порядок: проверьте документ, удостоверяющий личность спортсмена — без
        него взвешивание не проводится. Затем нажмите на спортсмена в списке
        «Зарегистрированные», заполните данные и вес, определите категорию.
      </p>

      <div className="mb-6 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3">
        <p className="text-sm text-foreground">
          {allWeighed ? (
            <>Все спортсмены взвешены ({totalWeighed} из {totalEventRegistrations}).</>
          ) : (
            <>
              Взвешено {totalWeighed} из {totalEventRegistrations}
              {weighingConfirmed ? " (взвешивание подтверждено вручную)" : ""}.
            </>
          )}
        </p>
        {weighingConfirmed ? (
          <Button
            type="button"
            variant="sameOutline"
            size="sm"
            onClick={() => setIsRevokeWeighingOpen(true)}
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
            disabled={allWeighed}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
            title={allWeighed ? "Все спортсмены уже взвешены" : undefined}
          >
            <BadgeCheck className="mr-1.5 h-4 w-4" />
            Подтвердить взвешивание
          </Button>
        )}
      </div>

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
                  setValidationErrors({ ...validationErrors, firstName: false });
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
                  setValidationErrors({ ...validationErrors, lastName: false });
                }}
                placeholder="Фамилия"
                className={validationErrors.lastName ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
            </div>
            <div>
              <Label htmlFor="middleName" className="mb-1">Отчество *</Label>
              <Input
                id="middleName"
                value={formData.middleName}
                onChange={(e) => {
                  setFormData({ ...formData, middleName: e.target.value });
                  setValidationErrors({ ...validationErrors, middleName: false });
                }}
                placeholder="Отчество"
                className={validationErrors.middleName ? "border-red-500 focus-visible:ring-red-500" : ""}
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
                  setValidationErrors({ ...validationErrors, dateOfBirth: false });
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
                  setValidationErrors({ ...validationErrors, weight: false });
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
                  setValidationErrors({ ...validationErrors, gender: false });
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
                  setValidationErrors({ ...validationErrors, disciplineName: false });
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
                        <TableHead>Документ</TableHead>
                        <TableHead>Дата регистрации</TableHead>
                        <TableHead>Оплата</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayedAllRegistrations.map((registration) => {
                        const isPaid = registration.isPaid;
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
                            <TableCell>
                              {idDocStatus[registration.user.id] === undefined ? (
                                <span className="text-muted-foreground">Проверяется…</span>
                              ) : idDocStatus[registration.user.id] ? (
                                <span className="inline-flex items-center gap-1 font-medium text-green-600 dark:text-green-400">
                                  <FileCheck2 className="h-4 w-4" />
                                  Есть
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-medium text-red-600 dark:text-red-400">
                                  <FileWarning className="h-4 w-4" />
                                  Нет
                                </span>
                              )}
                            </TableCell>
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
              Все зарегистрированные, не прошедшие взвешивание спортсмены будут отображаться здесь. Спортсмен без документа, удостоверяющего личность, к взвешиванию не допускается.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="max-w-5xl mt-8 bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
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

      <Modal
        open={!!editingRegistration}
        onOpenChange={(open) => !open && setEditingRegistration(null)}
        title="Редактирование данных спортсмена"
        description="Измените данные спортсмена и переопределите весовую категорию при необходимости"
        contentClassName="max-w-[calc(100%-2rem)] sm:max-w-5xl"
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
              disabled={!editFoundCategory || updatingParticipant || updatingRegistration}
            >
              {updatingParticipant || updatingRegistration ? "Сохранение..." : "Сохранить"}
            </Button>
          </div>
        }
      >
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
              <Label htmlFor="editMiddleName" className="mb-1">Отчество *</Label>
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
        title="Спортсмен не допущен к взвешиванию"
        cancelLabel="Закрыть"
        confirmLabel="Понятно"
        onConfirm={() => setBlockedByDoc(null)}
        onCancel={() => setBlockedByDoc(null)}
      >
        <div className="space-y-2 text-sm text-muted-foreground">
          <p className="flex items-start gap-2 text-foreground">
            <Ban className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            У спортсмена{" "}
            <span className="font-medium">
              {blockedByDoc?.user.name || "Без имени"}
            </span>{" "}
            ({blockedByDoc?.user.email}) не загружен документ, удостоверяющий
            личность.
          </p>
          <p>
            Без документа спортсмен к взвешиванию не допускается. Попросите его
            загрузить документ в личном кабинете (раздел «Документ,
            удостоверяющий личность»), после чего обновите эту страницу.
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
