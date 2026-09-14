"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { WeightCategoryDto as WeightCategory } from "@/entities/participant";
import { notify } from "@/shared/ui/notify";
import {
  findWeightCategory,
  createParticipant,
  updateParticipant,
  registerForCompetition,
  updateCompetitionRegistration,
  updateCompetitionRegistrationStatus,
  unregisterFromCompetition,
  useCompetitionRegistrations,
  type CompetitionRegistrationDto as CompetitionRegistration,
} from "@/entities/participant";
import {
  useEventRegistrations,
  useEvent,
  confirmEventWeighing,
  type EventRegistrationWithUser as EventRegistration,
} from "@/entities/event";
import { isPlatformAdmin, useMe } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import {
  calculateAge,
  emptyAthleteForm,
  formDisciplineName,
  serializeAthleteForm,
  validateAthleteForm,
  type AthleteFormData,
  type AthleteFormErrors,
} from "./athlete";
import { filterPendingRegistrations, filterWeighedRegistrations } from "./filter";
import { useIdDocStatus } from "./use-id-doc-status";
import { useInfiniteList } from "./use-infinite-list";

const getErrorMessage = (error: unknown): string =>
  error instanceof ApiError || error instanceof Error
    ? error.message
    : "Неизвестная ошибка";

/**
 * Корневой хук экрана взвешивания: инкапсулирует всё состояние
 * и все побочные эффекты, оставляя компонент чистой презентацией.
 */
export function useWeighingBoard() {
  const params = useParams();
  const router = useRouter();
  const eventId = (params?.id as string) || "";
  const { me, loading: meLoading } = useMe();
  const canAccess = isPlatformAdmin(me);

  useEffect(() => {
    if (meLoading) return;
    if (!canAccess) {
      router.push(me?.isJudge && eventId ? `/admin/${eventId}/mats` : "/");
    }
  }, [meLoading, canAccess, me?.isJudge, eventId, router]);

  // ---- Данные сервера -----------------------------------------------------
  const { data: eventData } = useEvent(eventId, {
    refetchInterval: 30_000,
  });
  const weighingConfirmed = eventData?.weighingConfirmed ?? false;
  const setupLocked = Boolean(eventData?.hasBrackets || eventData?.isOver);

  const {
    data: registrations,
    loading: registrationsLoading,
    refetch: registrationsRefetch,
  } = useCompetitionRegistrations(eventId, {
    // Поллинг: пока админ взвешивает, новые регистрации на соревнование
    // подъезжают сами (≤30 с).
    refetchInterval: 30_000,
  });

  const {
    data: eventRegistrations,
    loading: eventRegistrationsLoading,
    refetch: eventRegistrationsRefetch,
  } = useEventRegistrations(eventId, {
    refetchInterval: 30_000,
  });

  // ---- Форма создания -----------------------------------------------------
  const [formData, setFormData] = useState<AthleteFormData>(emptyAthleteForm);
  const [validationErrors, setValidationErrors] = useState<AthleteFormErrors>({});
  const [foundCategory, setFoundCategory] = useState<WeightCategory | null>(null);

  // ---- Форма редактирования ----------------------------------------------
  const [editingRegistration, setEditingRegistration] = useState<CompetitionRegistration | null>(null);
  const [editFormData, setEditFormData] = useState<AthleteFormData>(emptyAthleteForm);
  const [editErrors, setEditErrors] = useState<AthleteFormErrors>({});
  const [editFoundCategory, setEditFoundCategory] = useState<WeightCategory | null>(null);
  const [editInitialSnapshot, setEditInitialSnapshot] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // ---- Служебные состояния ------------------------------------------------
  const [blockedByDoc, setBlockedByDoc] = useState<EventRegistration | null>(null);
  const [isConfirmWeighingOpen, setIsConfirmWeighingOpen] = useState(false);
  const [isRevokeWeighingOpen, setIsRevokeWeighingOpen] = useState(false);
  const [pending, setPending] = useState({
    finding: false,
    creating: false,
    findingEdit: false,
    updating: false,
    deleting: false,
  });
  const setPendingFlag = (key: keyof typeof pending, value: boolean) =>
    setPending((prev) => ({ ...prev, [key]: value }));

  const { idDocStatus } = useIdDocStatus(eventRegistrations ?? undefined);

  // ---- Поиск и постраничная подгрузка списков -----------------------------
  const [searchQuery, setSearchQuery] = useState("");
  const [allRegistrationsSearchQuery, setAllRegistrationsSearchQuery] = useState("");

  const filteredRegistrations = useMemo(
    () => filterWeighedRegistrations(registrations ?? [], searchQuery),
    [registrations, searchQuery],
  );

  const filteredAllRegistrations = useMemo(
    () =>
      filterPendingRegistrations(
        eventRegistrations ?? [],
        registrations ?? undefined,
        allRegistrationsSearchQuery,
      ),
    [eventRegistrations, registrations, allRegistrationsSearchQuery],
  );

  const weighedList = useInfiniteList(filteredRegistrations.length, 10, searchQuery);
  const pendingList = useInfiniteList(
    filteredAllRegistrations.length,
    10,
    allRegistrationsSearchQuery,
  );

  const displayedRegistrations = useMemo(
    () => filteredRegistrations.slice(0, weighedList.visibleCount),
    [filteredRegistrations, weighedList.visibleCount],
  );

  const displayedAllRegistrations = useMemo(
    () => filteredAllRegistrations.slice(0, pendingList.visibleCount),
    [filteredAllRegistrations, pendingList.visibleCount],
  );

  // ---- Форма: обновление полей -------------------------------------------
  const patchWithErrors = (
    setter: React.Dispatch<React.SetStateAction<AthleteFormData>>,
    errorSetter: React.Dispatch<React.SetStateAction<AthleteFormErrors>>,
    patch: Partial<AthleteFormData>,
  ) => {
    setter((prev) => ({ ...prev, ...patch }));
    errorSetter((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(patch) as (keyof AthleteFormData)[]) {
        next[key] = undefined;
      }
      return next;
    });
  };

  /** Обновление полей основной формы со сбросом ошибок изменённых полей. */
  const updateForm = (patch: Partial<AthleteFormData>) =>
    patchWithErrors(setFormData, setValidationErrors, patch);

  /** Обновление полей формы редактирования со сбросом ошибок изменённых полей. */
  const updateEditForm = (patch: Partial<AthleteFormData>) =>
    patchWithErrors(setEditFormData, setEditErrors, patch);

  // ---- Поиск весовой категории -------------------------------------------
  const findCategoryFor = async (
    data: AthleteFormData,
    onSuccess: (category: WeightCategory | null) => void,
    flag: keyof typeof pending,
  ) => {
    const errors = validateAthleteForm(data);
    if (Object.keys(errors).length > 0) {
      if (flag === "finding") setValidationErrors(errors);
      else setEditErrors(errors);
      notify.error("Заполните обязательные поля");
      return;
    }
    if (flag === "finding") setValidationErrors({});
    else setEditErrors({});

    setPendingFlag(flag, true);
    try {
      const category = await findWeightCategory({
        age: calculateAge(data.dateOfBirth),
        weight: parseFloat(data.weight),
        gender: data.gender,
        disciplineName: data.disciplineName,
      });
      onSuccess(category);
      notify.success(
        category ? "Весовая категория найдена" : "Подходящая весовая категория не найдена",
      );
    } catch (error: unknown) {
      notify.error("Ошибка при поиске категории: " + getErrorMessage(error));
    } finally {
      setPendingFlag(flag, false);
    }
  };

  const handleFindCategory = () =>
    findCategoryFor(formData, setFoundCategory, "finding");

  const handleFindEditCategory = () =>
    findCategoryFor(editFormData, setEditFoundCategory, "findingEdit");

  // ---- Регистрация (создание) --------------------------------------------
  const handleSubmit = async () => {
    if (setupLocked || weighingConfirmed) {
      notify.error(
        weighingConfirmed
          ? "Сначала отмените подтверждение взвешивания"
          : "Сетки уже сформированы — добавлять нельзя",
      );
      return;
    }
    if (!foundCategory) {
      notify.error("Сначала найдите весовую категорию");
      return;
    }

    setPendingFlag("creating", true);
    try {
      const participant = await createParticipant({
        firstName: formData.firstName,
        lastName: formData.lastName,
        middleName: formData.middleName,
        dateOfBirth: formData.dateOfBirth
          ? formData.dateOfBirth.toISOString()
          : new Date().toISOString(),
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
        ...emptyAthleteForm,
        gender: savedGender,
        disciplineName: savedDisciplineName,
      });
      setFoundCategory(null);

      await registrationsRefetch();
    } catch (error: unknown) {
      notify.error("Ошибка при регистрации: " + getErrorMessage(error));
    } finally {
      setPendingFlag("creating", false);
    }
  };

  // ---- Редактирование ------------------------------------------------------
  const isEditDirty =
    editInitialSnapshot !== null &&
    serializeAthleteForm(editFormData, editFoundCategory?.id ?? null) !== editInitialSnapshot;

  const handleEdit = (registration: CompetitionRegistration) => {
    if (setupLocked || weighingConfirmed) {
      notify.error(
        weighingConfirmed
          ? "Взвешивание подтверждено. Сначала отмените подтверждение."
          : "Сетки уже сформированы. Изменить взвешивание нельзя.",
      );
      return;
    }
    setEditingRegistration(registration);
    setShowDeleteConfirm(false);
    const participant = registration.participant;
    const initialForm: AthleteFormData = {
      firstName: participant.firstName,
      lastName: participant.lastName,
      middleName: participant.middleName || "",
      dateOfBirth: new Date(participant.dateOfBirth),
      gender: participant.gender,
      weight: participant.weight.toString(),
      organization: participant.organization || "",
      disciplineName: formDisciplineName(registration.weightCategory.discipline.name),
    };
    setEditFormData(initialForm);
    setEditFoundCategory(registration.weightCategory);
    setEditInitialSnapshot(serializeAthleteForm(initialForm, registration.weightCategory.id));
    setEditErrors({});
  };

  const resetEditState = () => {
    setEditingRegistration(null);
    setEditInitialSnapshot(null);
    setEditErrors({});
    setEditFoundCategory(null);
  };

  const handleSaveEdit = async () => {
    if (!editingRegistration || !editFoundCategory) {
      notify.error("Сначала найдите весовую категорию");
      return;
    }

    const errors = validateAthleteForm(editFormData);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      notify.error("Заполните обязательные поля");
      return;
    }
    setEditErrors({});

    setPendingFlag("updating", true);
    try {
      await updateParticipant(editingRegistration.participant.id, {
        firstName: editFormData.firstName,
        lastName: editFormData.lastName,
        middleName: editFormData.middleName || null,
        dateOfBirth: editFormData.dateOfBirth
          ? editFormData.dateOfBirth.toISOString()
          : new Date().toISOString(),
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
      resetEditState();
      await registrationsRefetch();
    } catch (error: unknown) {
      notify.error("Ошибка при обновлении: " + getErrorMessage(error));
    } finally {
      setPendingFlag("updating", false);
    }
  };

  const handleDeleteRegistration = async () => {
    if (!editingRegistration) return;

    setPendingFlag("deleting", true);
    try {
      await unregisterFromCompetition(editingRegistration.id);

      notify.success("Запись о взвешивании удалена");
      resetEditState();
      setShowDeleteConfirm(false);

      await registrationsRefetch();
      await eventRegistrationsRefetch();
    } catch (error: unknown) {
      notify.error("Ошибка при удалении: " + getErrorMessage(error));
    } finally {
      setPendingFlag("deleting", false);
    }
  };

  // ---- Перенос данных пользователя в форму --------------------------------
  const fillFormFromRegistration = (registration: EventRegistration) => {
    const user = registration.user;
    if (!user) return;

    const nameParts = (user.name || "").trim().split(/\s+/);
    setFormData((prev) => ({
      ...prev,
      lastName: nameParts[0] || "",
      firstName: nameParts[1] || "",
      middleName: nameParts.slice(2).join(" ") || "",
      dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth) : undefined,
      organization: user.organization || "",
      gender: user.gender || "",
    }));

    notify.success("Данные пользователя перенесены в форму");
  };

  const handleSelectRegisteredUser = (registration: EventRegistration) => {
    if (!registration.user) return;
    if (setupLocked) {
      notify.error("Сетки уже сформированы. Изменить взвешивание нельзя.");
      return;
    }
    if (weighingConfirmed) {
      notify.error(
        "Взвешивание подтверждено. Сначала отмените подтверждение.",
      );
      return;
    }
    if (idDocStatus[registration.user.id] === false) {
      setBlockedByDoc(registration);
      return;
    }
    fillFormFromRegistration(registration);
  };

  // ---- Сохранение дисциплины и пола между сессиями ------------------------
  useEffect(() => {
    if (typeof window === "undefined" || !eventId) return;

    const storageKey = `weighing_form_${eventId}`;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as { gender?: string; disciplineName?: string };
        setFormData((prev) => ({
          ...prev,
          gender: parsed.gender || "",
          disciplineName: parsed.disciplineName || "",
        }));
      }
    } catch (error) {
      console.error("Error parsing stored form data:", error);
    }
  }, [eventId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storageKey = `weighing_form_${eventId}`;
    localStorage.setItem(
      storageKey,
      JSON.stringify({ gender: formData.gender, disciplineName: formData.disciplineName }),
    );
  }, [formData.gender, formData.disciplineName, eventId]);

  // ---- Подтверждение взвешивания ------------------------------------------
  const handleConfirmWeighing = async () => {
    try {
      await confirmEventWeighing(eventId, true);
      setIsConfirmWeighingOpen(false);
      notify.success("Взвешивание подтверждено — сетки можно формировать");
    } catch (error) {
      notify.error(
        error instanceof ApiError ? error.message : "Ошибка подтверждения взвешивания",
      );
    }
  };

  const handleRevokeWeighing = async () => {
    try {
      await confirmEventWeighing(eventId, false);
      setIsRevokeWeighingOpen(false);
      notify.success("Подтверждение взвешивания отменено");
    } catch (error) {
      notify.error(error instanceof ApiError ? error.message : "Ошибка отмены подтверждения");
    }
  };

  const totalEventRegistrations = eventRegistrations?.length || 0;
  const totalWeighed = registrations?.length || 0;
  /** Сколько регистраций на событие ещё без записи взвешивания. */
  const pendingWeighCount = useMemo(
    () =>
      filterPendingRegistrations(
        eventRegistrations ?? [],
        registrations ?? undefined,
        "",
      ).length,
    [eventRegistrations, registrations],
  );
  const allWeighed =
    totalEventRegistrations > 0 && pendingWeighCount === 0;
  /** Форма заблокирована после подтверждения или когда сетки уже есть. */
  const formLocked = setupLocked || weighingConfirmed;

  return {
    // данные
    eventId,
    canAccess,
    meLoading,
    weighingConfirmed,
    setupLocked,
    formLocked,
    allWeighed,
    totalWeighed,
    totalEventRegistrations,
    pendingWeighCount,
    // основная форма
    formData,
    validationErrors,
    foundCategory,
    updateForm,
    handleFindCategory,
    handleSubmit,
    findingCategory: pending.finding,
    creatingParticipant: pending.creating,
    // списки
    eventRegistrationsLoading,
    registrationsLoading,
    displayedAllRegistrations,
    displayedRegistrations,
    filteredAllRegistrationsCount: filteredAllRegistrations.length,
    filteredRegistrationsCount: filteredRegistrations.length,
    pendingListScrollRef: pendingList.scrollRef,
    weighedListScrollRef: weighedList.scrollRef,
    searchQuery,
    setSearchQuery,
    allRegistrationsSearchQuery,
    setAllRegistrationsSearchQuery,
    // документы и выбор пользователя
    idDocStatus,
    handleSelectRegisteredUser,
    blockedByDoc,
    setBlockedByDoc,
    fillFormFromRegistration,
    // редактирование
    editingRegistration,
    editFormData,
    editErrors,
    editFoundCategory,
    isEditDirty,
    showDeleteConfirm,
    setShowDeleteConfirm,
    updateEditForm,
    handleEdit,
    handleSaveEdit,
    handleDeleteRegistration,
    handleFindEditCategory,
    resetEditState,
    findingEditCategory: pending.findingEdit,
    updatingParticipant: pending.updating,
    updatingRegistration: pending.updating,
    deletingRegistration: pending.deleting,
    // подтверждение взвешивания
    isConfirmWeighingOpen,
    setIsConfirmWeighingOpen,
    isRevokeWeighingOpen,
    setIsRevokeWeighingOpen,
    handleConfirmWeighing,
    handleRevokeWeighing,
  };
}

export type WeighingBoardModel = ReturnType<typeof useWeighingBoard>;
