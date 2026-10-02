"use client";

import { DatePicker } from "@/shared/ui/date-picker";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { FieldError } from "@/shared/ui/field-error";
import { DISCIPLINES } from "@/entities/participant";

import type { AthleteFormData, AthleteFormErrors } from "../model/athlete";

type AthleteFormFieldsProps = {
  idPrefix: string;
  data: AthleteFormData;
  errors: AthleteFormErrors;
  onChange: (patch: Partial<AthleteFormData>) => void;
  disabled?: boolean;
};

/**
 * Поля формы спортсмена (ФИО, дата рождения, вес, пол, дисциплина, организация).
 * Используется в форме взвешивания и в модалке редактирования.
 */
export function AthleteFormFields({
  idPrefix,
  data,
  errors,
  onChange,
  disabled = false,
}: AthleteFormFieldsProps) {
  const errorClass = (hasError?: string) =>
    hasError ? "border-red-500 focus-visible:ring-red-500" : "";

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="min-w-0">
          <Label
            htmlFor={`${idPrefix}LastName`}
            className="mb-1"
            required
            invalid={Boolean(errors.lastName)}
          >
            Фамилия
          </Label>
          <Input
            id={`${idPrefix}LastName`}
            value={data.lastName}
            onChange={(e) => onChange({ lastName: e.target.value })}
            placeholder="Фамилия"
            disabled={disabled}
            aria-invalid={Boolean(errors.lastName)}
            className={errorClass(errors.lastName)}
          />
          <FieldError>{errors.lastName}</FieldError>
        </div>
        <div className="min-w-0">
          <Label
            htmlFor={`${idPrefix}FirstName`}
            className="mb-1"
            required
            invalid={Boolean(errors.firstName)}
          >
            Имя
          </Label>
          <Input
            id={`${idPrefix}FirstName`}
            value={data.firstName}
            onChange={(e) => onChange({ firstName: e.target.value })}
            placeholder="Имя"
            disabled={disabled}
            aria-invalid={Boolean(errors.firstName)}
            className={errorClass(errors.firstName)}
          />
          <FieldError>{errors.firstName}</FieldError>
        </div>
        <div className="min-w-0">
          <Label
            htmlFor={`${idPrefix}MiddleName`}
            className="mb-1"
            required
            invalid={Boolean(errors.middleName)}
          >
            Отчество
          </Label>
          <Input
            id={`${idPrefix}MiddleName`}
            value={data.middleName}
            onChange={(e) => onChange({ middleName: e.target.value })}
            placeholder="Отчество"
            disabled={disabled}
            aria-invalid={Boolean(errors.middleName)}
            className={errorClass(errors.middleName)}
          />
          <FieldError>{errors.middleName}</FieldError>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="min-w-0">
          <Label
            className="mb-1"
            required
            invalid={Boolean(errors.dateOfBirth)}
          >
            Дата рождения
          </Label>
          <DatePicker
            date={data.dateOfBirth}
            onSelect={(date) => onChange({ dateOfBirth: date })}
            placeholder={
              idPrefix === "edit" ? "Выберите дату рождения" : "Дата рождения"
            }
            error={Boolean(errors.dateOfBirth)}
            disabled={disabled}
          />
          <FieldError>{errors.dateOfBirth}</FieldError>
        </div>
        <div className="min-w-0">
          <Label
            htmlFor={`${idPrefix}Weight`}
            className="mb-1"
            required
            invalid={Boolean(errors.weight)}
          >
            Вес (кг)
          </Label>
          <Input
            id={`${idPrefix}Weight`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={data.weight}
            onChange={(e) =>
              onChange({ weight: e.target.value.replace(/[^0-9.,]/g, "") })
            }
            onFocus={(e) => e.currentTarget.select()}
            placeholder="Вес в кг"
            disabled={disabled}
            aria-invalid={Boolean(errors.weight)}
            className={errorClass(errors.weight)}
          />
          <FieldError>{errors.weight}</FieldError>
        </div>
        <div className="min-w-0">
          <Label
            htmlFor={`${idPrefix}Gender`}
            className="mb-1"
            required
            invalid={Boolean(errors.gender)}
          >
            Пол
          </Label>
          <Select
            value={data.gender}
            onValueChange={(value) => onChange({ gender: value })}
            disabled={disabled}
          >
            <SelectTrigger
              className={`w-full min-w-0 ${errors.gender ? "border-red-500 focus:ring-red-500" : ""}`}
            >
              <SelectValue placeholder="Выберите пол" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MALE">Мужской</SelectItem>
              <SelectItem value="FEMALE">Женский</SelectItem>
            </SelectContent>
          </Select>
          <FieldError>{errors.gender}</FieldError>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="min-w-0">
          <Label
            htmlFor={`${idPrefix}Discipline`}
            className="mb-1"
            required
            invalid={Boolean(errors.disciplineName)}
          >
            Дисциплина
          </Label>
          <Select value={data.disciplineName} disabled>
            <SelectTrigger
              className={`w-full min-w-0 ${errors.disciplineName ? "border-red-500 focus:ring-red-500" : ""}`}
            >
              <SelectValue placeholder="Укажите дату рождения" />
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
          <p className="mt-1 text-xs text-muted-foreground">
            Определяется автоматически по возрасту: до 16 лет включительно —
            традиционный, старше — классический.
          </p>
          <FieldError>{errors.disciplineName}</FieldError>
        </div>
        <div className="min-w-0 md:col-span-2">
          <Label htmlFor={`${idPrefix}Organization`} className="mb-1">
            Организация
          </Label>
          <Input
            id={`${idPrefix}Organization`}
            value={data.organization}
            onChange={(e) => onChange({ organization: e.target.value })}
            placeholder="Название организации/клуба"
            disabled={disabled}
          />
          <FieldError>{errors.organization}</FieldError>
        </div>
      </div>
    </>
  );
}
