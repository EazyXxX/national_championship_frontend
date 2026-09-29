"use client";

import { cn } from "@/shared/lib/utils";
import {
  getPasswordStrength,
  type PasswordStrength,
} from "@/shared/lib/validation";

const LEVELS: Record<
  PasswordStrength,
  { label: string; bar: string; text: string }
> = {
  weak: {
    label: "Слабый",
    bar: "bg-red-500",
    text: "text-red-600 dark:text-red-400",
  },
  medium: {
    label: "Средний",
    bar: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
  },
  strong: {
    label: "Сильный",
    bar: "bg-green-600",
    text: "text-green-700 dark:text-green-400",
  },
};

type PasswordStrengthMeterProps = {
  password: string;
  /** Скрывать блок, пока поле пустое (по умолчанию), чтобы не шуметь на старте. */
  className?: string;
};

/**
 * Индикатор надёжности под полем пароля (регистрация, сброс пароля).
 * Три сегмента-полоски + текстовая оценка. Декоративные полоски скрыты
 * от скринридеров: смысл несёт aria-live текст, который объявляется
 * при смене уровня.
 */
export function PasswordStrengthMeter({
  password,
  className,
}: PasswordStrengthMeterProps) {
  if (!password) return null;

  const strength = getPasswordStrength(password);
  const level = LEVELS[strength];
  const filled = strength === "weak" ? 1 : strength === "medium" ? 2 : 3;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div aria-hidden className="flex flex-1 gap-1">
        {[0, 1, 2].map((segment) => (
          <span
            key={segment}
            className={cn(
              "h-1 flex-1 rounded-full bg-muted transition-colors",
              segment < filled && level.bar,
            )}
          />
        ))}
      </div>
      <span
        className={cn("text-xs font-medium whitespace-nowrap", level.text)}
        aria-live="polite"
      >
        {level.label}
      </span>
    </div>
  );
}
