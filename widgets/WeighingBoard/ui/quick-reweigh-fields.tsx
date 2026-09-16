"use client";

import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { FieldError } from "@/shared/ui/field-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { DISCIPLINES } from "@/entities/participant";

type QuickReweighFieldsProps = {
  weight: string;
  weightError?: string;
  disciplineName: string;
  disabled?: boolean;
  onWeightChange: (value: string) => void;
  onDisciplineChange: (value: string) => void;
};

/**
 * Сокращённая форма быстрого перевзвешивания: только вес и дисциплина.
 * Используется в мобильном шите «Быстрое перевзвешивание»; полное
 * редактирование остаётся в отдельной модалке.
 */
export function QuickReweighFields({
  weight,
  weightError,
  disciplineName,
  disabled = false,
  onWeightChange,
  onDisciplineChange,
}: QuickReweighFieldsProps) {
  const errorClass = (hasError?: string) =>
    hasError ? "border-red-500 focus-visible:ring-red-500" : "";

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="min-w-0">
        <Label
          htmlFor="quickWeight"
          className="mb-1"
          required
          invalid={Boolean(weightError)}
        >
          Вес (кг)
        </Label>
        <Input
          id="quickWeight"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={weight}
          onChange={(e) =>
            onWeightChange(e.target.value.replace(/[^0-9.,]/g, ""))
          }
          onFocus={(e) => e.currentTarget.select()}
          disabled={disabled}
          aria-invalid={Boolean(weightError)}
          className={errorClass(weightError)}
        />
        <FieldError>{weightError}</FieldError>
      </div>
      <div className="min-w-0">
        <Label
          htmlFor="quickDiscipline"
          className="mb-1"
          required
          invalid={Boolean(!disciplineName)}
        >
          Дисциплина
        </Label>
        <Select
          value={disciplineName}
          onValueChange={onDisciplineChange}
          disabled={disabled}
        >
          <SelectTrigger
            id="quickDiscipline"
            className={`w-full min-w-0 ${!disciplineName ? "border-red-500 focus:ring-red-500" : ""}`}
          >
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
  );
}
