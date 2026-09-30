"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { isCommonPassword } from "@/shared/lib/password-requirements";
import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  passwordByteLength,
} from "@/shared/lib/validation";

export type PasswordRequirementState = {
  minLength: boolean;
  underByteLimit: boolean;
  notCommon: boolean;
};

/**
 * Текущее состояние требований (переиспользуется формой при валидации).
 *
 * До первого символа не выполнен ни один пункт: пустая строка формально
 * укладывается и в лимит байт (0 <= 72), и в словарь, но чек-лист не должен
 * поздравлять с ничем — поэтому оба пункта гаснут вместе с длиной.
 */
export function passwordRequirementState(
  password: string,
): PasswordRequirementState {
  const typed = password.length > 0;

  return {
    minLength: password.length >= PASSWORD_MIN_LENGTH,
    underByteLimit: typed && passwordByteLength(password) <= PASSWORD_MAX_BYTES,
    notCommon: typed && !isCommonPassword(password),
  };
}

type PasswordRequirementsProps = {
  password: string;
  className?: string;
};

/**
 * Чек-лист требований под полем пароля (регистрация). Пункт «не из списка
 * распространённых» — подсказка, а не блокер: словарный отказ приходит от
 * бэкенда (см. passwordPolicyFieldError). Длина — настоящий блокер.
 */
export function PasswordRequirements({
  password,
  className,
}: PasswordRequirementsProps) {
  const state = passwordRequirementState(password);

  const items: Array<{ met: boolean; label: string }> = [
    {
      met: state.minLength,
      label: `Не менее ${PASSWORD_MIN_LENGTH} символов`,
    },
    {
      met: state.underByteLimit,
      label: `Не длиннее ${PASSWORD_MAX_BYTES} байт (примерно ${PASSWORD_MAX_BYTES / 2} русских символов)`,
    },
    {
      met: state.notCommon,
      label:
        password.length > 0 && !state.notCommon
          ? "Слишком распространённый пароль — придумайте другой"
          : "Не из списка распространённых (проверим и по базам утечек)",
    },
  ];

  return (
    <ul className={cn("space-y-1", className)}>
      {items.map((item) => (
        <li
          key={item.label}
          data-met={item.met ? "true" : "false"}
          className={cn(
            "flex items-center gap-1.5 text-xs leading-4",
            item.met ? "text-muted-foreground/50" : "text-foreground",
          )}
        >
          {item.met ? (
            <Check
              className="h-3.5 w-3.5 text-green-600 dark:text-green-400"
              aria-hidden
            />
          ) : (
            <X className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
          )}
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
