"use client"

import React, { useCallback } from "react"
import { format, parse, isValid } from "date-fns"
import { ru } from "date-fns/locale"
import { Calendar as CalendarIcon } from "lucide-react"

import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Calendar } from "@/shared/ui/calendar"
import { Input } from "@/shared/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover"

interface DatePickerProps {
  date?: Date
  onSelect?: (date: Date | undefined) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  error?: boolean
}

export function DatePicker({
  date,
  onSelect,
  placeholder = "Выберите дату",
  className,
  disabled = false,
  error = false,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [inputValue, setInputValue] = React.useState("")
  const [tempSelectedDate, setTempSelectedDate] = React.useState<Date | undefined>(date)

  // Используем ref для хранения последнего значения date, чтобы избежать лишних обновлений
  const dateRef = React.useRef(date)
  React.useEffect(() => {
    dateRef.current = date
  }, [date])

  // Обновляем inputValue при изменении date
  React.useEffect(() => {
    if (date) {
      setInputValue(format(date, "dd.MM.yyyy", { locale: ru }))
    } else {
      setInputValue("")
    }
  }, [date])

  // Синхронизируем tempSelectedDate с date только при открытии popover
  React.useEffect(() => {
    if (open) {
      setTempSelectedDate(dateRef.current)
    }
  }, [open])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInputValue(value)

    // Пытаемся распарсить дату в формате dd.MM.yyyy
    const parsedDate = parse(value, "dd.MM.yyyy", new Date(), { locale: ru })

    if (isValid(parsedDate) && value.length === 10) {
      onSelect?.(parsedDate)
    } else if (value === "") {
      onSelect?.(undefined)
    }
  }

  const handleInputBlur = () => {
    // При потере фокуса проверяем и форматируем дату
    if (inputValue && inputValue.length > 0) {
      const parsedDate = parse(inputValue, "dd.MM.yyyy", new Date(), { locale: ru })
      if (isValid(parsedDate)) {
        setInputValue(format(parsedDate, "dd.MM.yyyy", { locale: ru }))
        onSelect?.(parsedDate)
      } else {
        // Если невалидная дата, возвращаем к последней валидной
        if (date) {
          setInputValue(format(date, "dd.MM.yyyy", { locale: ru }))
        } else {
          setInputValue("")
        }
      }
    }
  }

  // Мемоизируем обработчик выбора даты для избежания лишних ре-рендеров
  // Используем прямой вызов setState без дополнительных оберток
  const handleDateSelect = useCallback((newDate: Date | undefined) => {
    // Прямое обновление состояния - React должен обработать это синхронно
    if (newDate) {
      setTempSelectedDate(newDate)
    } else {
      setTempSelectedDate(undefined)
    }
  }, [])

  const handleApply = () => {
    if (tempSelectedDate) {
      onSelect?.(tempSelectedDate)
      setInputValue(format(tempSelectedDate, "dd.MM.yyyy", { locale: ru }))
    }
    setOpen(false)
  }

  const handleCancel = () => {
    setTempSelectedDate(date)
    setOpen(false)
  }

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen)
    // При закрытии поповера сбрасываем tempSelectedDate к исходному значению
    if (!newOpen) {
      setTempSelectedDate(dateRef.current)
    }
  }

  return (
    <div className={cn("flex gap-2", className)}>
      <Input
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
          "flex-1",
          error && "border-red-500 focus-visible:ring-red-500"
        )}
      />
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={disabled}
            className={cn(
              error && "border-red-500 focus-visible:ring-red-500"
            )}
          >
            <CalendarIcon className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-auto p-0 border shadow-lg"
          align="start"
          side="bottom"
          collisionPadding={8}
        >
          {/* Фиксированная высота поповера: календарь займет всё доступное пространство, кнопки будут прижаты вниз */}
          <div className="flex h-[340px] flex-col min-w-[330px]">
            <div className="flex-1 min-h-[340px]">
              <Calendar
                mode="single"
                selected={tempSelectedDate}
                onSelect={(newDate) => {
                  // Прямое обновление без useCallback для максимальной скорости
                  setTempSelectedDate(newDate || undefined)
                }}
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2 p-3 border-t bg-background">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancel}
              >
                Отмена
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleApply}
                disabled={!tempSelectedDate}
              >
                Применить
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
