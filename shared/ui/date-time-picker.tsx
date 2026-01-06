"use client"

import * as React from "react"
import { format } from "date-fns"
import { ru } from "date-fns/locale"
import { Calendar as CalendarIcon, Clock } from "lucide-react"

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
}

export function DateTimePicker({
  date,
  onSelect,
  placeholder = "Выберите дату и время",
  className,
  disabled = false,
  error = false,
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

  const displayValue = selectedDate
    ? `${format(selectedDate, "PPP", { locale: ru })} ${timeValue || format(selectedDate, "HH:mm", { locale: ru })}`
    : placeholder

  return (
    <div className="flex gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            data-empty={!selectedDate}
            disabled={disabled}
            className={cn(
              "flex-1 justify-start text-left font-normal",
              !selectedDate && "text-muted-foreground",
              error && "border-red-500 focus-visible:ring-red-500",
              className
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {selectedDate ? format(selectedDate, "PPP", { locale: ru }) : <span>{placeholder}</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0  h-full min-w-[330px]" align="start">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={handleDateSelect}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      <Input
        type="time"
        value={timeValue}
        onChange={handleTimeChange}
        disabled={disabled || !selectedDate}
        className={cn(
          "w-[120px]",
          error && "border-red-500 focus-visible:ring-red-500"
        )}
      />
    </div>
  )
}


