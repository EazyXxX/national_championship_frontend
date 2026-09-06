"use client";

import * as React from "react";
import { Search, X } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { Input } from "@/shared/ui/input";

type SearchInputProps = Omit<React.ComponentProps<"input">, "type"> & {
  /** Показывать крестик очистки (по умолчанию — когда есть значение) */
  showClearButton?: boolean;
  /** Скрывать иконку лупы слева */
  hideSearchIcon?: boolean;
  wrapperClassName?: string;
  onClear?: () => void;
};

/**
 * Поле поиска с иконкой лупы и крестиком очистки,
 * который появляется, когда поле не пустое.
 */
export function SearchInput({
  value,
  className,
  wrapperClassName,
  showClearButton = true,
  hideSearchIcon = false,
  onClear,
  onChange,
  ...props
}: SearchInputProps) {
  const handleClear = React.useCallback(() => {
    onClear?.();
    if (onChange) {
      const event = {
        target: { value: "" },
      } as unknown as React.ChangeEvent<HTMLInputElement>;
      onChange(event);
    }
  }, [onChange, onClear]);

  const isEmpty =
    value === undefined ||
    value === null ||
    String(value).length === 0;

  const showClear = showClearButton && !isEmpty;

  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      {!hideSearchIcon && (
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      )}
      <Input
        type="text"
        value={value}
        onChange={onChange}
        className={cn("pr-9", hideSearchIcon ? "pl-3" : "pl-9", className)}
        {...props}
      />
      {showClear && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
          aria-label="Очистить"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
