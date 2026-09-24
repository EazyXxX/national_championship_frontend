"use client";

import * as React from "react";
import { format, startOfDay, startOfMonth } from "date-fns";
import { ru } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";

import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Label } from "@/shared/ui/label";
import { Modal } from "@/shared/ui/modal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

interface DateTimePickerProps {
  date?: Date;
  onSelect?: (date: Date | undefined) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  error?: boolean;
  minDate?: Date;
}

function padTime(date: Date): string {
  const hours = date.getHours().toString().padStart(2, "0");
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
}

const HOURS = Array.from({ length: 24 }, (_, hour) =>
  hour.toString().padStart(2, "0"),
);
const MINUTE_STEP = 5;
const MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, index) =>
  (index * MINUTE_STEP).toString().padStart(2, "0"),
);
const DEFAULT_TIME = "12:00";

function minuteOptions(current: string): string[] {
  if (!current || MINUTES.includes(current)) return MINUTES;
  return [...MINUTES, current].sort();
}

function TimeSelect({
  label,
  value,
  options,
  disabled,
  hideLabel = false,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  disabled?: boolean;
  hideLabel?: boolean;
  onChange: (next: string) => void;
}) {
  const [listOpen, setListOpen] = React.useState(false);

  return (
    <div className="min-w-0">
      {!hideLabel && (
        <p className="mb-1 text-xs font-medium text-muted-foreground">
          {label}
        </p>
      )}
      <Select
        value={value || undefined}
        onValueChange={onChange}
        disabled={disabled}
        open={listOpen}
        onOpenChange={setListOpen}
      >
        <SelectTrigger
          aria-label={label}
          className={cn(
            "h-11 w-full min-w-0 bg-background py-0 text-base sm:h-9 max-sm:h-10",
            "*:data-[slot=select-value]:line-clamp-none *:data-[slot=select-value]:overflow-visible",
            listOpen &&
              "border-primary bg-accent text-foreground ring-2 ring-primary",
          )}
        >
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent className="z-[80] max-h-72">
          {options.map((item) => (
            <SelectItem key={item} value={item} className="min-h-11 text-base">
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function combineDateAndTime(day: Date, time: string): Date {
  const next = new Date(day);
  if (time) {
    const [hours, minutes] = time.split(":").map(Number);
    next.setHours(hours || 0, minutes || 0, 0, 0);
  } else {
    next.setHours(0, 0, 0, 0);
  }
  return next;
}

export function DateTimePicker({
  date,
  onSelect,
  placeholder = "Выберите дату",
  className,
  disabled = false,
  error = false,
  minDate,
}: DateTimePickerProps) {
  const isWide = useMediaQuery("(min-width: 768px)");
  const [open, setOpen] = React.useState(false);
  const [tempDay, setTempDay] = React.useState<Date | undefined>(date);
  const [tempTime, setTempTime] = React.useState(date ? padTime(date) : "");
  const [pendingTime, setPendingTime] = React.useState("");
  const [visibleMonth, setVisibleMonth] = React.useState<Date>(
    date ?? minDate ?? new Date(),
  );
  const wasOpenRef = React.useRef(false);

  const minDateRef = React.useRef(minDate);
  React.useEffect(() => {
    minDateRef.current = minDate;
  }, [minDate]);

  const dateRef = React.useRef(date);
  React.useEffect(() => {
    dateRef.current = date;
  }, [date]);

  const pendingTimeRef = React.useRef(pendingTime);
  React.useEffect(() => {
    pendingTimeRef.current = pendingTime;
  }, [pendingTime]);

  const timeValue = date ? padTime(date) : pendingTime;
  const sheetTime = tempTime || timeValue;
  const [formHour = "", formMinute = ""] = timeValue.split(":");
  const [sheetHour = "", sheetMinute = ""] = sheetTime.split(":");

  const commit = (day: Date | undefined, time: string) => {
    if (!day) {
      onSelect?.(undefined);
      return;
    }
    onSelect?.(combineDateAndTime(day, time || DEFAULT_TIME));
  };

  // Reset the sheet state only on the closed → open transition. Re-running
  // this while open (e.g. because of an unrelated parent re-render) would
  // discard the user's in-progress day/time selection.
  React.useEffect(() => {
    if (wasOpenRef.current === open) return;
    wasOpenRef.current = open;
    if (!open) {
      setTempDay(dateRef.current);
      return;
    }
    setTempDay(dateRef.current);
    setTempTime(
      dateRef.current ? padTime(dateRef.current) : pendingTimeRef.current,
    );
    setVisibleMonth(dateRef.current ?? minDateRef.current ?? new Date());
  }, [open]);

  const handleDaySelect = (newDate: Date | undefined) => {
    if (!newDate) {
      setTempDay(undefined);
      return;
    }
    if (minDate && startOfDay(newDate) < startOfDay(minDate)) return;
    setTempDay(newDate);
    // Follow the picked day so clicking a day from an adjacent month
    // (visible because of the 6-week grid) moves the calendar there.
    setVisibleMonth(newDate);
    if (isWide) {
      commit(newDate, timeValue || DEFAULT_TIME);
      setOpen(false);
      return;
    }
    if (!tempTime && !timeValue) {
      setTempTime(DEFAULT_TIME);
    }
  };

  const handleTimeChange = (time: string) => {
    setPendingTime(time);
    if (date) commit(date, time);
  };

  const handleApply = () => {
    if (!tempDay) return;
    commit(tempDay, tempTime || timeValue || DEFAULT_TIME);
    setOpen(false);
  };

  const handleCancel = () => {
    setTempDay(dateRef.current);
    setOpen(false);
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setTempDay(dateRef.current);
  };

  const calendar = (
    <Calendar
      mode="single"
      selected={tempDay}
      onSelect={handleDaySelect}
      month={visibleMonth}
      onMonthChange={setVisibleMonth}
      showOutsideDays
      fixedWeeks
      lockChrome={!isWide}
      disabled={minDate ? { before: minDate } : undefined}
      startMonth={minDate ? startOfMonth(minDate) : undefined}
      className={cn("bg-transparent", !isWide && "h-full min-h-0")}
    />
  );

  const dateTrigger = (
    <Button
      type="button"
      variant="outline"
      data-empty={!date}
      disabled={disabled}
      aria-invalid={error || undefined}
      onClick={isWide ? undefined : () => !disabled && setOpen(true)}
      className={cn(
        "h-11 min-w-0 w-full justify-start bg-background text-left font-normal sm:h-9",
        "focus-visible:ring-1 focus-visible:ring-inset",
        !date && "text-muted-foreground",
        error && "border-destructive aria-invalid:border-destructive",
        className,
      )}
    >
      <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
      {date ? (
        <span className="truncate">
          {format(date, isWide ? "d MMMM yyyy" : "d MMMM yyyy, HH:mm", {
            locale: ru,
          })}
        </span>
      ) : (
        <span className="truncate">
          {isWide ? placeholder : "Выберите дату и время события"}
        </span>
      )}
    </Button>
  );

  const renderTimeFields = (
    hour: string,
    minute: string,
    onChange: (time: string) => void,
    locked = false,
    withHeading = true,
  ) => (
    <div>
      {withHeading && <Label className="text-sm">Время</Label>}
      <div className={cn("grid grid-cols-2 gap-2", withHeading && "mt-1.5")}>
        <TimeSelect
          label="Часы"
          value={hour}
          options={HOURS}
          disabled={disabled || locked}
          hideLabel={!withHeading}
          onChange={(nextHour) => onChange(`${nextHour}:${minute || "00"}`)}
        />
        <TimeSelect
          label="Минуты"
          value={minute}
          options={minuteOptions(minute)}
          disabled={disabled || locked}
          hideLabel={!withHeading}
          onChange={(nextMinute) => onChange(`${hour || "12"}:${nextMinute}`)}
        />
      </div>
    </div>
  );

  return (
    <div className="grid min-w-0 gap-1.5">
      {isWide ? (
        <>
          <div className="flex min-w-0 items-center gap-2">
            <div className="min-w-0 flex-1">
              <Popover open={open} onOpenChange={handleOpenChange}>
                <PopoverTrigger asChild>{dateTrigger}</PopoverTrigger>
                <PopoverContent
                  className="w-[min(24rem,calc(100vw-2rem))] overflow-visible border-zinc-300 bg-zinc-50 p-0 shadow-lg dark:border-zinc-600 dark:bg-zinc-800"
                  align="start"
                >
                  {calendar}
                </PopoverContent>
              </Popover>
            </div>
            <div className="w-[14rem] shrink-0">
              {renderTimeFields(
                formHour,
                formMinute,
                handleTimeChange,
                !date,
                false,
              )}
            </div>
          </div>
          {!date && (
            <p className="text-xs text-muted-foreground">
              Сначала выберите дату
            </p>
          )}
        </>
      ) : (
        <>
          {dateTrigger}
          <Modal
            open={open}
            onOpenChange={handleOpenChange}
            title="Дата и время"
            pinEnd
            contentClassName="sm:max-w-[24rem]"
            sheetHeightClassName="max-sm:!max-h-[97svh] max-sm:!max-h-[97dvh]"
            onOpenAutoFocus={(event) => event.preventDefault()}
            footer={
              <div className="flex w-full flex-col gap-2 max-sm:gap-1.5">
                {renderTimeFields(
                  sheetHour,
                  sheetMinute,
                  setTempTime,
                  !tempDay,
                )}
                {/* Fixed-height hint slot: reserves space so the sheet keeps
                    the same size whether or not the hint is shown. */}
                <p
                  className={cn(
                    "mt-1 min-h-5 text-xs text-muted-foreground max-sm:mt-1.5 max-sm:min-h-6",
                    !tempDay ? "opacity-100" : "invisible",
                  )}
                >
                  Сначала выберите дату в календаре
                </p>
                <div className="flex flex-col gap-2 max-sm:flex-row max-sm:gap-2">
                  <Button
                    type="button"
                    className="h-11 w-full !border-0 shadow-none outline-none ring-0 sm:h-9"
                    onClick={handleApply}
                    disabled={!tempDay}
                  >
                    Применить
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 w-full !border-0 text-muted-foreground shadow-none outline-none ring-0 hover:bg-white/10 hover:text-foreground sm:h-9"
                    onClick={handleCancel}
                  >
                    Отмена
                  </Button>
                </div>
              </div>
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
