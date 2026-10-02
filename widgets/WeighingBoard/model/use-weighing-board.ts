"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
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
  isSamePersonAsCompetitionReg,
  type CompetitionRegistrationDto as CompetitionRegistration,
} from "@/entities/participant";
import {
  useEventRegistrations,
  useEventLocked,
  eventLockHeadline,
  confirmEventWeighing,
  type EventRegistrationWithUser as EventRegistration,
} from "@/entities/event";
import { isPlatformAdmin, useMe } from "@/entities/user";
import { notifyApiError } from "@/shared/api/notifyError";
import {
  calculateAge,
  disciplineNameForDateOfBirth,
  emptyAthleteForm,
  formDisciplineName,
  serializeAthleteForm,
  validateAthleteForm,
  type AthleteFormData,
  type AthleteFormErrors,
} from "./athlete";
import {
  filterPendingRegistrations,
  filterWeighedRegistrations,
} from "./filter";
import { useIdDocStatus } from "./use-id-doc-status";
import { useInfiniteList } from "./use-infinite-list";

/** Источник открытия мобильного шита взвешивания. */
type CreateSheetState =
  { mode: "manual" } | { mode: "pending"; pendingId: string } | null;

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
  /** Телефоны (max-sm): взвешивание открывается нижним шитом, а не карточкой. */
  const isCompact = useMediaQuery("(max-width: 639px)");

  useEffect(() => {
    if (meLoading) return;
    if (!canAccess) {
      router.push(me?.isJudge && eventId ? `/admin/${eventId}/mats` : "/");
    }
  }, [meLoading, canAccess, me?.isJudge, eventId, router]);

  // ---- Данные сервера -----------------------------------------------------
  // Единая подписка на событие: она же отдаёт рассчитанные блокировки — ту же
  // политику, что и бэкенд (entities/event/lib/eventStageLock).
  const { lock } = useEventLocked(eventId);
  const weighingConfirmed = lock.weighingConfirmed;
  const setupLocked = lock.setupLocked;

  /**
   * Одна причина блокировки на все точки входа — тосты, баннер и подсказки.
   * Порядок важен: отмена и архив старше завершения, завершение — старше
   * старта, а сформированные сетки закрывают взвешивание независимо от
   * подтверждения (отменить подтверждение не вернёт формам доступ).
   */
  const weighingLockedMessage = lock.paymentsLocked
    ? `${eventLockHeadline(lock)} — добавлять и менять результаты взвешивания нельзя.`
    : lock.hasBrackets
      ? "Сетки уже сформированы — добавлять и менять результаты взвешивания нельзя."
      : "Взвешивание подтверждено — сначала отмените подтверждение.";

  const {
    data: registrations,
    loading: registrationsLoading,
    error: registrationsError,
    refetch: registrationsRefetch,
  } = useCompetitionRegistrations(eventId, {
    // Поллинг: пока админ взвешивает, новые регистрации на соревнование
    // подъезжают сами (≤30 с).
    refetchInterval: 30_000,
  });

  const {
    data: eventRegistrations,
    loading: eventRegistrationsLoading,
    error: eventRegistrationsError,
    refetch: eventRegistrationsRefetch,
  } = useEventRegistrations(eventId, {
    refetchInterval: 30_000,
  });

  // ---- Форма создания -----------------------------------------------------
  const [formData, setFormData] = useState<AthleteFormData>(emptyAthleteForm);
  const [validationErrors, setValidationErrors] = useState<AthleteFormErrors>(
    {},
  );
  const [foundCategory, setFoundCategory] = useState<WeightCategory | null>(
    null,
  );
  const [createSheet, setCreateSheet] = useState<CreateSheetState>(null);

  // ---- Форма редактирования ----------------------------------------------
  const [editingRegistration, setEditingRegistration] =
    useState<CompetitionRegistration | null>(null);
  const [editFormData, setEditFormData] =
    useState<AthleteFormData>(emptyAthleteForm);
  const [editErrors, setEditErrors] = useState<AthleteFormErrors>({});
  const [editFoundCategory, setEditFoundCategory] =
    useState<WeightCategory | null>(null);
  const [editInitialSnapshot, setEditInitialSnapshot] = useState<string | null>(
    null,
  );
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // ---- Служебные состояния ------------------------------------------------
  const [blockedByDoc, setBlockedByDoc] = useState<EventRegistration | null>(
    null,
  );
  const [isConfirmWeighingOpen, setIsConfirmWeighingOpen] = useState(false);
  const [isRevokeWeighingOpen, setIsRevokeWeighingOpen] = useState(false);
  const [pending, setPending] = useState({
    finding: false,
    creating: false,
    findingEdit: false,
    updating: false,
    deleting: false,
    quickFind: false,
    quickSaving: false,
  });
  const setPendingFlag = (key: keyof typeof pending, value: boolean) =>
    setPending((prev) => ({ ...prev, [key]: value }));

  const { idDocStatus } = useIdDocStatus(eventRegistrations ?? undefined);

  // ---- Поиск и постраничная подгрузка списков -----------------------------
  const [searchQuery, setSearchQuery] = useState("");
  const [allRegistrationsSearchQuery, setAllRegistrationsSearchQuery] =
    useState("");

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

  const weighedList = useInfiniteList(
    filteredRegistrations.length,
    10,
    searchQuery,
  );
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

  /**
   * Дополняет патч формы производной дисциплиной: она зависит только от возраста,
   * поэтому при изменении (или сбросе) даты рождения пересчитывается сама.
   * Ключ проверяем через `in`, чтобы отличить сброс даты от «поля нет в патче».
   */
  const withDerivedDiscipline = (
    patch: Partial<AthleteFormData>,
  ): Partial<AthleteFormData> =>
    "dateOfBirth" in patch
      ? {
          ...patch,
          disciplineName: disciplineNameForDateOfBirth(patch.dateOfBirth),
        }
      : patch;

  /** Обновление полей основной формы со сбросом ошибок изменённых полей. */
  const updateForm = (patch: Partial<AthleteFormData>) =>
    patchWithErrors(
      setFormData,
      setValidationErrors,
      withDerivedDiscipline(patch),
    );

  /** Обновление полей формы редактирования со сбросом ошибок изменённых полей.
   * Если изменились поля, влияющие на весовую категорию (вес, пол, дата
   * рождения), сбрасываем найденную категорию — она больше неактуальна. */
  const updateEditForm = (patch: Partial<AthleteFormData>) => {
    patchWithErrors(
      setEditFormData,
      setEditErrors,
      withDerivedDiscipline(patch),
    );
    if (
      patch.weight !== undefined ||
      patch.gender !== undefined ||
      patch.dateOfBirth !== undefined
    ) {
      setEditFoundCategory(null);
    }
  };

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
        category
          ? "Весовая категория найдена"
          : "Подходящая весовая категория не найдена",
      );
    } catch (error: unknown) {
      notifyApiError(error, "Не удалось найти весовую категорию");
    } finally {
      setPendingFlag(flag, false);
    }
  };

  const handleFindCategory = () =>
    findCategoryFor(formData, setFoundCategory, "finding");

  const handleFindEditCategory = () =>
    findCategoryFor(editFormData, setEditFoundCategory, "findingEdit");

  // ---- Перенос данных пользователя в форму --------------------------------
  const fillFormFromRegistration = (
    registration: EventRegistration,
    options: { silent?: boolean; resetWeight?: boolean } = {},
  ) => {
    const user = registration.user;
    if (!user) return;
    const { silent = false, resetWeight = false } = options;

    const nameParts = (user.name || "").trim().split(/\s+/);
    const dateOfBirth = user.dateOfBirth
      ? new Date(user.dateOfBirth)
      : undefined;
    setFormData((prev) => ({
      ...prev,
      lastName: nameParts[0] || "",
      firstName: nameParts[1] || "",
      middleName: nameParts.slice(2).join(" ") || "",
      dateOfBirth,
      organization: user.organization || "",
      gender: user.gender || "",
      weight: resetWeight ? "" : prev.weight,
      // Дисциплина всегда выводится из возраста — вручную не выбирается.
      disciplineName: disciplineNameForDateOfBirth(dateOfBirth),
    }));

    if (!silent) notify.success("Данные пользователя перенесены в форму");
  };

  const handleSelectRegisteredUser = (registration: EventRegistration) => {
    if (!registration.user) return;
    if (setupLocked || weighingConfirmed) {
      notify.error(weighingLockedMessage);
      return;
    }
    if (idDocStatus[registration.user.id] === false) {
      setBlockedByDoc(registration);
      return;
    }
    if (isCompact) {
      openWeighSheet(registration);
    } else {
      fillFormFromRegistration(registration);
    }
  };

  /** Открыть шит взвешивания с уже заполненными данными спортсмена. */
  const openWeighSheet = (registration: EventRegistration) => {
    if (!registration.user) return;
    fillFormFromRegistration(registration, {
      silent: true,
      resetWeight: true,
    });
    setValidationErrors({});
    setFoundCategory(null);
    setCreateSheet({ mode: "pending", pendingId: registration.id });
  };

  // ---- Открытие/закрытие мобильного шита взвешивания ----------------------
  const openManualCreate = () => {
    if (setupLocked || weighingConfirmed) {
      notify.error(weighingLockedMessage);
      return;
    }
    setValidationErrors({});
    setFoundCategory(null);
    setFormData((prev) => ({
      ...emptyAthleteForm,
      gender: prev.gender,
    }));
    setCreateSheet({ mode: "manual" });
  };

  const closeCreateSheet = () => {
    if (createSheet) {
      setFormData((prev) => ({
        ...emptyAthleteForm,
        gender: prev.gender,
      }));
    }
    setCreateSheet(null);
    setValidationErrors({});
    setFoundCategory(null);
  };

  /** После регистрации текущего — подставить следующего невзвешенного из очереди. */
  const advanceToNextPending = (currentPendingId: string): boolean => {
    const index = filteredAllRegistrations.findIndex(
      (registration) => registration.id === currentPendingId,
    );
    // Спортсмена уже нет в очереди (например, его взвесили параллельно) —
    // не перескакиваем на начало списка, а просто закрываем шит.
    if (index === -1) return false;
    for (let i = index + 1; i < filteredAllRegistrations.length; i++) {
      const candidate = filteredAllRegistrations[i];
      // Спортсмена без документа пропускаем — он и так подсвечен в списке.
      if (idDocStatus[candidate.user.id] === false) continue;
      fillFormFromRegistration(candidate, { silent: true, resetWeight: true });
      setCreateSheet({ mode: "pending", pendingId: candidate.id });
      return true;
    }
    return false;
  };

  /** Продолжить взвешивание без документа: открыть шит с данными спортсмена. */
  const handleProceedWithoutDoc = () => {
    if (!blockedByDoc) return;
    if (isCompact) {
      openWeighSheet(blockedByDoc);
    } else {
      fillFormFromRegistration(blockedByDoc);
    }
    setBlockedByDoc(null);
  };

  // ---- Регистрация (создание) --------------------------------------------
  const handleSubmit = async () => {
    if (setupLocked || weighingConfirmed) {
      notify.error(weighingLockedMessage);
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
      setValidationErrors({});
      setFoundCategory(null);

      if (createSheet?.mode === "pending") {
        // Потоковый режим: сразу подставляем следующего из очереди.
        const advanced = advanceToNextPending(createSheet.pendingId);
        if (!advanced) {
          setCreateSheet(null);
          setFormData({ ...emptyAthleteForm, gender: savedGender });
        }
      } else {
        setCreateSheet(null);
        setFormData({ ...emptyAthleteForm, gender: savedGender });
      }

      await registrationsRefetch();
    } catch (error: unknown) {
      notifyApiError(error, "Не удалось зарегистрировать спортсмена");
    } finally {
      setPendingFlag("creating", false);
    }
  };

  // ---- Редактирование ------------------------------------------------------
  const isEditDirty =
    editInitialSnapshot !== null &&
    serializeAthleteForm(editFormData, editFoundCategory?.id ?? null) !==
      editInitialSnapshot;

  /**
   * Изменились ли входные данные поиска категории (вес, дисциплина или что-то,
   * влияющее на категорию: пол, дата рождения). Без этой проверки кнопка
   * «Определить весовую категорию» недоступна после смены пола/даты.
   */
  const isEditCategoryInputDirty =
    editInitialSnapshot !== null &&
    (editFormData.weight !==
      editingRegistration?.participant.weight?.toString() ||
      editFormData.disciplineName !==
        formDisciplineName(
          editingRegistration.weightCategory.discipline.name,
        ) ||
      editFormData.gender !== editingRegistration.participant.gender ||
      editFormData.dateOfBirth?.toISOString() !==
        new Date(editingRegistration.participant.dateOfBirth).toISOString());

  const handleEdit = (registration: CompetitionRegistration) => {
    if (setupLocked || weighingConfirmed) {
      notify.error(weighingLockedMessage);
      return;
    }
    setEditingRegistration(registration);
    setShowDeleteConfirm(false);
    const participant = registration.participant;
    const dateOfBirth = new Date(participant.dateOfBirth);
    // Дисциплина определяется возрастом участника, а не прежним выбором.
    const derivedDiscipline = disciplineNameForDateOfBirth(dateOfBirth);
    const storedDiscipline = formDisciplineName(
      registration.weightCategory.discipline.name,
    );
    const initialForm: AthleteFormData = {
      firstName: participant.firstName,
      lastName: participant.lastName,
      middleName: participant.middleName || "",
      dateOfBirth,
      gender: participant.gender,
      weight: participant.weight.toString(),
      organization: participant.organization || "",
      disciplineName: derivedDiscipline,
    };
    setEditFormData(initialForm);
    // Сохранённую категорию переиспользуем только если её дисциплина совпадает
    // с дисциплиной по возрасту: иначе она устарела и её нужно найти заново.
    setEditFoundCategory(
      storedDiscipline === derivedDiscipline
        ? registration.weightCategory
        : null,
    );
    setEditInitialSnapshot(
      serializeAthleteForm(initialForm, registration.weightCategory.id),
    );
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
      notifyApiError(error, "Не удалось обновить данные спортсмена");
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
      notifyApiError(error, "Не удалось удалить запись о взвешивании");
    } finally {
      setPendingFlag("deleting", false);
    }
  };

  // ---- Быстрое перевзвешивание (мобильный шит) -----------------------------
  const [quickEditRegistration, setQuickEditRegistration] =
    useState<CompetitionRegistration | null>(null);
  const [quickEditWeight, setQuickEditWeight] = useState("");
  const [quickEditWeightError, setQuickEditWeightError] = useState<
    string | undefined
  >(undefined);
  const [quickEditDisciplineName, setQuickEditDisciplineName] = useState("");
  const [quickEditCategory, setQuickEditCategory] =
    useState<WeightCategory | null>(null);

  const handleQuickEdit = (registration: CompetitionRegistration) => {
    if (setupLocked || weighingConfirmed) {
      notify.error(weighingLockedMessage);
      return;
    }
    const participant = registration.participant;
    // Дисциплина — производная от возраста: в быстром перевзвешивании она только
    // показывается, вручную не меняется.
    const derivedDiscipline = disciplineNameForDateOfBirth(
      new Date(participant.dateOfBirth),
    );
    setQuickEditRegistration(registration);
    setQuickEditWeight(participant.weight.toString());
    setQuickEditWeightError(undefined);
    setQuickEditDisciplineName(derivedDiscipline);
    // Сохранённую категорию переиспользуем только при совпадении дисциплины.
    setQuickEditCategory(
      formDisciplineName(registration.weightCategory.discipline.name) ===
        derivedDiscipline
        ? registration.weightCategory
        : null,
    );
  };

  const updateQuickEditWeight = (value: string) => {
    setQuickEditWeight(value);
    setQuickEditWeightError(undefined);
    setQuickEditCategory(null);
  };

  const closeQuickEdit = () => {
    setQuickEditRegistration(null);
    setQuickEditWeight("");
    setQuickEditWeightError(undefined);
    setQuickEditDisciplineName("");
    setQuickEditCategory(null);
  };

  const isQuickEditWeightDirty = quickEditRegistration
    ? quickEditWeight !== quickEditRegistration.participant.weight.toString() ||
      quickEditDisciplineName !==
        formDisciplineName(quickEditRegistration.weightCategory.discipline.name)
    : false;

  const handleQuickFindCategory = async () => {
    if (!quickEditRegistration) return;
    if (!quickEditDisciplineName) {
      notify.error("Выберите дисциплину");
      return;
    }
    const weight = parseFloat(quickEditWeight);
    if (!quickEditWeight || Number.isNaN(weight) || weight <= 0) {
      setQuickEditWeightError("Вес должен быть положительным числом");
      return;
    }
    setQuickEditWeightError(undefined);

    setPendingFlag("quickFind", true);
    try {
      const category = await findWeightCategory({
        age: calculateAge(
          new Date(quickEditRegistration.participant.dateOfBirth),
        ),
        weight,
        gender: quickEditRegistration.participant.gender,
        disciplineName: quickEditDisciplineName,
      });
      setQuickEditCategory(category);
      notify.success(
        category
          ? "Весовая категория найдена"
          : "Подходящая весовая категория не найдена",
      );
    } catch (error: unknown) {
      notifyApiError(error, "Не удалось найти весовую категорию");
    } finally {
      setPendingFlag("quickFind", false);
    }
  };

  const handleQuickSave = async () => {
    if (!quickEditRegistration || !quickEditCategory) {
      notify.error("Сначала найдите весовую категорию");
      return;
    }
    const weight = parseFloat(quickEditWeight);
    if (Number.isNaN(weight) || weight <= 0) {
      setQuickEditWeightError("Вес должен быть положительным числом");
      return;
    }

    setPendingFlag("quickSaving", true);
    try {
      await updateParticipant(quickEditRegistration.participant.id, {
        weight,
      });
      if (quickEditCategory.id !== quickEditRegistration.weightCategory.id) {
        await updateCompetitionRegistration(quickEditRegistration.id, {
          weightCategoryId: quickEditCategory.id,
        });
      }
      notify.success("Вес спортсмена обновлён");
      closeQuickEdit();
      await registrationsRefetch();
    } catch (error: unknown) {
      notifyApiError(error, "Не удалось обновить данные спортсмена");
    } finally {
      setPendingFlag("quickSaving", false);
    }
  };

  const handleFullEditFromQuick = () => {
    if (quickEditRegistration) handleEdit(quickEditRegistration);
    closeQuickEdit();
  };

  // ---- Сохранение пола между сессиями -------------------------------------
  // Дисциплина не сохраняется: она всегда выводится из даты рождения.
  useEffect(() => {
    if (typeof window === "undefined" || !eventId) return;

    const storageKey = `weighing_form_${eventId}`;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as { gender?: string };
        setFormData((prev) => ({
          ...prev,
          gender: parsed.gender || "",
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
      JSON.stringify({
        gender: formData.gender,
      }),
    );
  }, [formData.gender, eventId]);

  // ---- Подтверждение взвешивания ------------------------------------------
  const handleConfirmWeighing = async () => {
    // Страховка от гонки: модалка могла остаться открытой с момента завершения
    // соревнования (кнопка уже погашена, но подтверждение успело бы уйти).
    if (setupLocked) {
      notify.error(weighingLockedMessage);
      return;
    }
    try {
      await confirmEventWeighing(eventId, true);
      setIsConfirmWeighingOpen(false);
      notify.success("Взвешивание подтверждено — сетки можно формировать");
    } catch (error) {
      notifyApiError(error, "Не удалось подтвердить взвешивание");
    }
  };

  const handleRevokeWeighing = async () => {
    if (setupLocked) {
      notify.error(weighingLockedMessage);
      return;
    }
    try {
      await confirmEventWeighing(eventId, false);
      setIsRevokeWeighingOpen(false);
      notify.success("Подтверждение взвешивания отменено");
    } catch (error) {
      notifyApiError(error, "Не удалось отменить подтверждение взвешивания");
    }
  };

  const totalEventRegistrations = eventRegistrations?.length || 0;
  const totalWeighed = registrations?.length || 0;
  /**
   * Спортсмены, добавленные прямо на взвешивании («с места»): их нет среди
   * регистраций на событие, они существуют только как записи взвешивания.
   */
  const onsiteWeighed = useMemo(
    () =>
      (registrations ?? []).filter(
        (compReg) =>
          !(eventRegistrations ?? []).some((eventReg) =>
            isSamePersonAsCompetitionReg(eventReg, compReg),
          ),
      ),
    [eventRegistrations, registrations],
  );
  const totalOnsite = onsiteWeighed.length;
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
  /**
   * Взвешены все, если не осталось никого из зарегистрированных на событие;
   * «сместные» спортсмены ни на что не влияют — их взвешивание добровольное.
   * Но если регистраций на событие нет вообще (все пришли сразу на
   * взвешивание), завершением считаем и этот случай: иначе подтвердить
   * взвешивание нельзя было бы никогда, а без него не сформировать сетки.
   */
  const allWeighed =
    pendingWeighCount === 0 &&
    (totalEventRegistrations > 0 || totalWeighed > 0);

  /** Общий итог по спортсменам в сетках: учётные + добавленные с места. */
  const totalAthletes = totalWeighed + pendingWeighCount;
  /** Форма заблокирована после подтверждения или когда сетки уже есть. */
  const formLocked = setupLocked || weighingConfirmed;

  return {
    // данные
    eventId,
    canAccess,
    meLoading,
    weighingConfirmed,
    /** Полный набор блокировок события — для подсказок кнопок. */
    stageLock: lock,
    /** Готовая причина блокировки — для баннера. */
    weighingLockedMessage,
    setupLocked,
    formLocked,
    allWeighed,
    totalWeighed,
    totalEventRegistrations,
    totalOnsite,
    pendingWeighCount,
    totalAthletes,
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
    error: registrationsError ?? eventRegistrationsError ?? null,
    refetch: async () => {
      await Promise.all([registrationsRefetch(), eventRegistrationsRefetch()]);
    },
    // мобильный шит взвешивания
    isCompact,
    createSheet,
    openManualCreate,
    closeCreateSheet,
    handleProceedWithoutDoc,
    // быстрое перевзвешивание
    quickEditRegistration,
    quickEditWeight,
    quickEditWeightError,
    quickEditDisciplineName,
    quickEditCategory,
    handleQuickEdit,
    updateQuickEditWeight,
    handleQuickFindCategory,
    handleQuickSave,
    closeQuickEdit,
    handleFullEditFromQuick,
    findingQuickCategory: pending.quickFind,
    savingQuickEdit: pending.quickSaving,
    isQuickEditWeightDirty,
    // редактирование
    editingRegistration,
    editFormData,
    editErrors,
    editFoundCategory,
    isEditDirty,
    isEditCategoryInputDirty,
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
