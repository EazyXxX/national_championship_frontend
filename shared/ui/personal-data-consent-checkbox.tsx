"use client";

import Link from "next/link";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  CONSENT_HINT_TEXT,
  CONSENT_LINK_TEXT,
  CONSENT_PLAIN_TEXT,
} from "@/shared/config/legal";
import { cn } from "@/shared/lib/utils";

type Props = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Компактный вариант для окна политики (меньше вертикальных отступов). */
  compact?: boolean;
  className?: string;
  id?: string;
};

/**
 * Чекбокс согласия на обработку персональных данных (152-ФЗ).
 *
 * Один компонент на форму регистрации и на окно политики, чтобы текст
 * согласия и ссылка на политику не расходились.
 *
 * Разметка намеренно на нативных `<label>`/`<Link>`, а не на `Label` из
 * ui-kit: shadcn-`Label` — это `LabelPrimitive.Root` (без клика по чекбоксу
 * и без связи с ним), внутри другого `<label>` он ломает и переключение
 * галочки, и доступное имя контрола. Нативный `<label htmlFor>` решает оба
 * вопроса и корректно кликается на тачскрине.
 */
export function PersonalDataConsentCheckbox({
  checked,
  onCheckedChange,
  compact = false,
  className,
  id = "personal-data-consent",
}: Props) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        aria-describedby={`${id}-hint`}
        className={cn("shrink-0", compact ? "mt-0.5" : "mt-1")}
      />
      <label
        htmlFor={id}
        className={cn(
          "cursor-pointer font-normal text-muted-foreground",
          compact ? "text-xs leading-5" : "text-sm leading-5",
        )}
      >
        {CONSENT_PLAIN_TEXT}{" "}
        <Link
          href="/legal"
          target="_blank"
          rel="noopener noreferrer"
          className="text-foreground underline underline-offset-2 transition-colors hover:text-primary"
        >
          {CONSENT_LINK_TEXT}
        </Link>
        <span id={`${id}-hint`} className="block text-xs leading-4">
          {CONSENT_HINT_TEXT}
        </span>
      </label>
    </div>
  );
}

export default PersonalDataConsentCheckbox;
