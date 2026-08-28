"use client"

import * as React from "react"
import { format, startOfDay } from "date-fns"
import { ru } from "date-fns/locale"
import { Calendar as CalendarIcon } from "lucide-react"

import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Calendar } from "@/shared/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover"
import { Input } from "@/shared/ui/input"

interface DateTimePickerProps {
  date?: Date
  onSelect?: (date: Date | undefined) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  error?: boolean
  minDate?: Date
}

export function DateTimePicker({
  date,
  onSelect,
  placeholder = "Выберите дату и время",
  className,
  disabled = false,
  error = false,
  minDate,
}: DateTimePickerProps) {
  const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(date)
  const [timeValue, setTimeValue] = React.useState<string>("")

  React.useEffect(() => {
    if (date) {
      setSelectedDate(date)
      const hours = date.getHours().toString().padStart(2, "0")
      const minutes = date.getMinutes().toString().padStart(2, "0")
      setTimeValue(`${hours}:${minutes}`)
    } else {
      setSelectedDate(undefined)
      setTimeValue("")
    }
  }, [date])

  const handleDateSelect = (newDate: Date | undefined) => {
    if (!newDate) {
      setSelectedDate(undefined)
      onSelect?.(undefined)
      return
    }

    if (minDate && startOfDay(newDate) < startOfDay(minDate)) {
      return
    }

    // Если время уже выбрано, объединяем дату и время
    if (timeValue) {
      const [hours, minutes] = timeValue.split(":").map(Number)
      const combinedDate = new Date(newDate)
      combinedDate.setHours(hours || 0, minutes || 0, 0, 0)
      setSelectedDate(combinedDate)
      onSelect?.(combinedDate)
    } else {
      // Если время не выбрано, устанавливаем только дату с временем по умолчанию (00:00)
      const combinedDate = new Date(newDate)
      combinedDate.setHours(0, 0, 0, 0)
      setSelectedDate(combinedDate)
      onSelect?.(combinedDate)
    }
  }

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = e.target.value
    setTimeValue(time)

    if (selectedDate && time) {
      const [hours, minutes] = time.split(":").map(Number)
      const combinedDate = new Date(selectedDate)
      combinedDate.setHours(hours || 0, minutes || 0, 0, 0)
      setSelectedDate(combinedDate)
      onSelect?.(combinedDate)
    }
  }

  return (
    <div className="flex gap-1">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            data-empty={!selectedDate}
            disabled={disabled}
            aria-invalid={error || undefined}
            className={cn(
              "min-w-0 flex-1 justify-start text-left font-normal focus-visible:ring-1 focus-visible:ring-inset",
              !selectedDate && "text-muted-foreground",
              error && "border-destructive aria-invalid:border-destructive",
              className
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {selectedDate ? format(selectedDate, "PPP", { locale: ru }) : <span>{placeholder}</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto min-w-0 max-w-[min(330px,calc(100vw-2rem))] overflow-visible p-0"
          align="start"
        >
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={handleDateSelect}
            disabled={minDate ? { before: minDate } : undefined}
            startMonth={minDate}
          />
        </PopoverContent>
      </Popover>
      <Input
        type="time"
        autoComplete="off"
        value={timeValue}
        onChange={handleTimeChange}
        disabled={disabled || !selectedDate}
        className={cn(
          "w-[4.75rem] min-w-0 shrink-0 px-1.5 text-sm",
          "[&::-webkit-calendar-picker-indicator]:ml-0 [&::-webkit-calendar-picker-indicator]:w-3.5",
          "[&::-webkit-datetime-edit]:p-0 [&::-webkit-datetime-edit-fields-wrapper]:p-0",
          error && "border-destructive",
        )}
      />
    </div>
  )
}


