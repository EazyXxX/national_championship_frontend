import { DISCIPLINES } from "@/entities/participant";

export type AthleteFormData = {
  firstName: string;
  lastName: string;
  middleName: string;
  dateOfBirth: Date | undefined;
  gender: string;
  weight: string;
  organization: string;
  disciplineName: string;
};

export type AthleteFormErrors = Partial<Record<keyof AthleteFormData, string>>;

/**
 * Возраст, до которого включительно спортсмен выступает в традиционном
 * панкратионе. Старше — классический панкратион.
 */
export const TRADITIONAL_DISCIPLINE_MAX_AGE = 16;

export const emptyAthleteForm: AthleteFormData = {
  firstName: "",
  lastName: "",
  middleName: "",
  dateOfBirth: undefined,
  gender: "",
  weight: "",
  organization: "",
  disciplineName: "",
};

export function calculateAge(dateOfBirth: Date | undefined): number {
  if (!dateOfBirth) return 0;
  const birthDate = dateOfBirth;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age;
}

export function disciplineLabel(displayName: string): string {
  if (displayName === "Traditional Pankration")
    return "традиционный панкратион";
  if (displayName === "Classical Pankration") return "классический панкратион";
  return displayName;
}

/**
 * Дисциплина по возрасту участника: детям до 16 лет включительно — традиционный
 * панкратион, спортсменам старше — классический. Выбор дисциплины в форме
 * автоматический и вручную не редактируется.
 */
export function disciplineNameForAge(age: number): string {
  return age <= TRADITIONAL_DISCIPLINE_MAX_AGE
    ? DISCIPLINES.TRADITIONAL.name
    : DISCIPLINES.CLASSICAL.name;
}

/**
 * Дисциплина по дате рождения. Пока дата не выбрана, дисциплина не определена
 * (пустая строка) — форма и валидация ждут дату рождения.
 */
export function disciplineNameForDateOfBirth(
  dateOfBirth: Date | undefined,
): string {
  if (!dateOfBirth) return "";
  return disciplineNameForAge(calculateAge(dateOfBirth));
}

export function validateAthleteForm(data: AthleteFormData): AthleteFormErrors {
  const errors: AthleteFormErrors = {};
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
    if (Number.isNaN(w) || w <= 0)
      errors.weight = "Вес должен быть положительным числом";
  }
  if (!data.disciplineName) errors.disciplineName = "Выберите дисциплину";
  return errors;
}

export function serializeAthleteForm(
  form: AthleteFormData,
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

export function formDisciplineName(discipline: string): string {
  if (discipline === "traditional") return DISCIPLINES.TRADITIONAL.name;
  if (discipline === "classical") return DISCIPLINES.CLASSICAL.name;
  return discipline;
}
