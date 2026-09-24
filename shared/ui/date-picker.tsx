"use client";

import React, { useCallback } from "react";
import { format, parse, isValid, startOfMonth } from "date-fns";
import { ru } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";

import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Input } from "@/shared/ui/input";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

interface DatePickerProps {
  date?: Date;
  onSelect?: (date: Date | undefined) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  error?: boolean;
  id?: string;
}

export function DatePicker({
  date,
  onSelect,
  placeholder = "Выберите дату",
  className,
  disabled = false,
  error = false,
  id,
}: DatePickerProps) {
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const [open, setOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState("");
  const [tempSelectedDate, setTempSelectedDate] = React.useState<
    Date | undefined
  >(date);
  const [visibleMonth, setVisibleMonth] = React.useState<Date>(() =>
    date ? startOfMonth(date) : new Date(),
  );

  const dateRef = React.useRef(date);
  React.useEffect(() => {
    dateRef.current = date;
  }, [date]);

  // Keep the calendar selection (and its displayed month) in sync with the
  // bound value, e.g. when the user types a date into the input.
  React.useEffect(() => {
    setTempSelectedDate(date);
    if (date) setVisibleMonth(startOfMonth(date));
  }, [date]);

  React.useEffect(() => {
    if (date) {
      setInputValue(format(date, "dd.MM.yyyy", { locale: ru }));
    } else {
      setInputValue("");
    }
  }, [date]);

  // When the popover/sheet opens, show the month of the current value instead
  // of defaulting to the current month.
  React.useEffect(() => {
    if (open) {
      setTempSelectedDate(dateRef.current);
      if (dateRef.current) {
        setVisibleMonth(startOfMonth(dateRef.current));
      }
    }
  }, [open]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);

    const parsedDate = parse(value, "dd.MM.yyyy", new Date(), { locale: ru });

    if (isValid(parsedDate) && value.length === 10) {
      onSelect?.(parsedDate);
    } else if (value === "") {
      onSelect?.(undefined);
    }
  };

  const handleInputBlur = () => {
    if (inputValue && inputValue.length > 0) {
      const parsedDate = parse(inputValue, "dd.MM.yyyy", new Date(), {
        locale: ru,
      });
      if (isValid(parsedDate)) {
        setInputValue(format(parsedDate, "dd.MM.yyyy", { locale: ru }));
        onSelect?.(parsedDate);
      } else if (date) {
        setInputValue(format(date, "dd.MM.yyyy", { locale: ru }));
      } else {
        setInputValue("");
      }
    }
  };

  const handleDateSelect = useCallback((newDate: Date | undefined) => {
    setTempSelectedDate(newDate);
    if (newDate) {
      setVisibleMonth(startOfMonth(newDate));
    }
  }, []);

  const handleApply = () => {
    if (tempSelectedDate) {
      onSelect?.(tempSelectedDate);
      setInputValue(format(tempSelectedDate, "dd.MM.yyyy", { locale: ru }));
    }
    setOpen(false);
  };

  const handleCancel = () => {
    setTempSelectedDate(date);
    setOpen(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setTempSelectedDate(dateRef.current);
    }
  };

  const calendar = (
    <Calendar
      mode="single"
      selected={tempSelectedDate}
      onSelect={handleDateSelect}
      month={visibleMonth}
      onMonthChange={setVisibleMonth}
      fixedWeeks
      lockChrome={!isDesktop}
      className={!isDesktop ? "h-full min-h-0" : undefined}
    />
  );

  const triggerButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={disabled}
      className={cn(
        "absolute top-1/2 right-0.5 z-10 h-8 w-8 -translate-y-1/2 text-muted-foreground hover:text-foreground",
        error && "text-red-500",
      )}
      aria-label="Открыть календарь"
      onClick={isDesktop ? undefined : () => !disabled && setOpen(true)}
    >
      <CalendarIcon className="h-4 w-4" />
    </Button>
  );

  return (
    <div className={cn("relative w-full", className)}>
      <Input
        id={id}
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck="false"
        data-form-type="other"
        className={cn(
          "pr-10",
          error && "border-red-500 focus-visible:ring-red-500",
        )}
      />
      {isDesktop ? (
        <Popover open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
          <PopoverContent
            className="w-auto max-w-[calc(100vw-2rem)] border p-0 shadow-lg"
            align="end"
            side="bottom"
            collisionPadding={8}
          >
            <div className="flex w-[min(22rem,calc(100vw-2rem))] flex-col">
              {calendar}
              <div className="grid grid-cols-2 gap-2 border-t bg-background p-3">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 w-full"
                  onClick={handleCancel}
                >
                  Отмена
                </Button>
                <Button
                  type="button"
                  className="h-9 w-full !border-0 shadow-none outline-none ring-0"
                  onClick={handleApply}
                  disabled={!tempSelectedDate}
                >
                  Применить
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      ) : (
        <>
          {triggerButton}
          <Modal
            open={open}
            onOpenChange={handleOpenChange}
            title={placeholder}
            pinEnd
            contentClassName="sm:max-w-[22rem]"
            sheetHeightClassName="max-sm:!max-h-[97svh] max-sm:!max-h-[97dvh]"
            onOpenAutoFocus={(event) => event.preventDefault()}
            footer={
              <ModalActions
                cancelLabel="Отмена"
                confirmLabel="Применить"
                disabled={!tempSelectedDate}
                onCancel={handleCancel}
                onConfirm={handleApply}
              />
            }
          >
            <div className="flex min-h-0 flex-1 flex-col overflow-clip">
              {calendar}
            </div>
          </Modal>
        </>
      )}
    </div>
  );
}
