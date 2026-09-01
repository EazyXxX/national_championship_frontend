"use client"

import * as React from "react"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react"
import {
  DayButton,
  DayPicker,
  getDefaultClassNames,
  useDayPicker,
  type RootProps,
  type ChevronProps,
  type WeekNumberProps,
  type MonthCaptionProps,
} from "react-day-picker"
import { ru } from "date-fns/locale"

import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"

type CalendarBounds = {
  startMonth?: Date
  endMonth?: Date
}

const CalendarBoundsContext = React.createContext<CalendarBounds>({})

function CustomCaption(props: MonthCaptionProps) {
  const { goToMonth, nextMonth, previousMonth } = useDayPicker()
  const { startMonth, endMonth } = React.useContext(CalendarBoundsContext)

  const displayMonth = props.calendarMonth.date
  const currentYear = displayMonth.getFullYear()
  const currentMonthIndex = displayMonth.getMonth()

  const months = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
  ]

  const currentYearValue = new Date().getFullYear()
  const minYear = startMonth?.getFullYear() ?? currentYearValue - 100
  const maxYear = endMonth?.getFullYear() ?? currentYearValue + 10
  const years = Array.from(
    { length: maxYear - minYear + 1 },
    (_, i) => minYear + i,
  )

  const isMonthDisabled = (monthIndex: number, year = currentYear) => {
    if (startMonth) {
      const candidate = new Date(year, monthIndex, 1)
      if (candidate < new Date(startMonth.getFullYear(), startMonth.getMonth(), 1)) {
        return true
      }
    }
    if (endMonth) {
      const candidate = new Date(year, monthIndex, 1)
      if (candidate > new Date(endMonth.getFullYear(), endMonth.getMonth(), 1)) {
        return true
      }
    }
    return false
  }

  const handleMonthChange = (monthIndex: string) => {
    const next = parseInt(monthIndex, 10)
    if (isMonthDisabled(next)) return
    goToMonth(new Date(currentYear, next, 1))
  }

  const handleYearChange = (year: string) => {
    const nextYear = parseInt(year, 10)
    const month = isMonthDisabled(currentMonthIndex, nextYear)
      ? (startMonth?.getMonth() ?? currentMonthIndex)
      : currentMonthIndex
    goToMonth(new Date(nextYear, month, 1))
  }

  return (
    <div className="rdp-caption flex items-center justify-between w-full gap-2">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        onClick={() => previousMonth && goToMonth(previousMonth)}
        disabled={!previousMonth}
      >
        <ChevronLeftIcon className="h-4 w-4" />
      </Button>
      <div className="flex items-center gap-2 flex-1">
        <Select
          value={currentMonthIndex.toString()}
          onValueChange={handleMonthChange}
        >
          <SelectTrigger className="h-8 w-full min-w-0 flex-1">
            <SelectValue>{months[currentMonthIndex]}</SelectValue>
          </SelectTrigger>
          <SelectContent className="min-w-[var(--radix-select-trigger-width)]">
            {months.map((month, index) => (
              <SelectItem
                key={index}
                value={index.toString()}
                disabled={isMonthDisabled(index)}
              >
                {month}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={currentYear.toString()}
          onValueChange={handleYearChange}
        >
          <SelectTrigger className="h-8 w-[6.5rem] shrink-0">
            <SelectValue>{currentYear}</SelectValue>
          </SelectTrigger>
          <SelectContent className="max-h-60 min-w-[var(--radix-select-trigger-width)]">
            {years.map((year) => (
              <SelectItem key={year} value={year.toString()}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        onClick={() => nextMonth && goToMonth(nextMonth)}
        disabled={!nextMonth}
      >
        <ChevronRightIcon className="h-4 w-4" />
      </Button>
    </div>
  )
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  components,
  startMonth,
  endMonth,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  const defaultClassNames = getDefaultClassNames()

  return (
    <CalendarBoundsContext.Provider value={{ startMonth, endMonth }}>
      <DayPicker
        startMonth={startMonth}
        endMonth={endMonth}
        locale={ru}
        weekStartsOn={1}
        showOutsideDays={showOutsideDays}
        className={cn(
          "bg-background group/calendar p-3 [--cell-size:2.25rem]",
          className,
        )}
        classNames={{
          root: cn("w-full", defaultClassNames.root),
          months: cn("relative flex w-full flex-col", defaultClassNames.months),
          month: cn("flex w-full flex-col gap-2", defaultClassNames.month),
          nav: cn("hidden", defaultClassNames.nav),
          button_previous: cn("hidden", defaultClassNames.button_previous),
          button_next: cn("hidden", defaultClassNames.button_next),
          month_caption: cn(
            "flex h-auto w-full items-center justify-center",
            defaultClassNames.month_caption,
          ),
          month_grid: cn("w-full table-fixed border-collapse", defaultClassNames.month_grid),
          weekdays: cn("w-full", defaultClassNames.weekdays),
          weekday: cn(
            "text-muted-foreground h-8 w-[14.2857%] select-none text-center text-sm font-medium",
            "[&:nth-child(6)]:text-red-600/80 dark:[&:nth-child(6)]:text-red-400/80",
            "[&:nth-child(7)]:text-red-600/80 dark:[&:nth-child(7)]:text-red-400/80",
            defaultClassNames.weekday,
          ),
          weeks: cn("w-full", defaultClassNames.weeks),
          week: cn("w-full", defaultClassNames.week),
          day: "relative h-9 w-[14.2857%] p-0 text-center align-middle",
          selected: "bg-transparent",
          range_start: cn("rounded-l-md", defaultClassNames.range_start),
          range_middle: cn("rounded-none", defaultClassNames.range_middle),
          range_end: cn("rounded-r-md", defaultClassNames.range_end),
          today: defaultClassNames.today,
          outside: cn(
            "text-muted-foreground",
            defaultClassNames.outside,
          ),
          disabled: cn("text-muted-foreground", defaultClassNames.disabled),
          hidden: cn("invisible", defaultClassNames.hidden),
          ...classNames,
        }}
        components={{
          ...(components || {}),
          MonthCaption: (captionProps: MonthCaptionProps) => (
            <CustomCaption {...captionProps} />
          ),
          Root: ({ className, rootRef, ...rootProps }: RootProps) => {
            return (
              <div
                data-slot="calendar"
                ref={rootRef}
                className={cn(className)}
                {...rootProps}
              />
            )
          },
          Chevron: ({ className, orientation, ...chevronProps }: ChevronProps) => {
            if (orientation === "left") {
              return (
                <ChevronLeftIcon className={cn("size-4", className)} {...chevronProps} />
              )
            }

            if (orientation === "right") {
              return (
                <ChevronRightIcon
                  className={cn("size-4", className)}
                  {...chevronProps}
                />
              )
            }

            return (
              <ChevronDownIcon className={cn("size-4", className)} {...chevronProps} />
            )
          },
          DayButton: CalendarDayButton,
          WeekNumber: ({ children, ...weekProps }: WeekNumberProps) => {
            return (
              <td {...weekProps}>
                <div className="flex size-[--cell-size] items-center justify-center text-center">
                  {children}
                </div>
              </td>
            )
          },
        } as never}
        {...props}
      />
    </CalendarBoundsContext.Provider>
  )
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  ...props
}: React.ComponentProps<typeof DayButton>) {
  const isWeekend = day.date.getDay() === 0 || day.date.getDay() === 6

  return (
    <Button
      variant="ghost"
      data-day={day.date.toLocaleDateString()}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-today={modifiers.today || undefined}
      className={cn(
        "mx-auto box-border size-8 rounded-md border-0 p-0 font-normal text-foreground shadow-none ring-0 outline-none",
        "hover:!bg-[color-mix(in_oklch,var(--main-red)_78%,white)] hover:!text-white",
        "focus-visible:border-0 focus-visible:ring-0 focus-visible:ring-offset-0",
        "transition-colors duration-150",
        isWeekend && !modifiers.selected && "text-red-600/80 dark:text-red-400/85",
        modifiers.today &&
          !modifiers.selected &&
          "bg-white/10 font-medium text-white",
        modifiers.selected &&
          "!bg-[var(--main-red)] text-white hover:!bg-[var(--main-red)] hover:!text-white",
        modifiers.outside &&
          !modifiers.selected &&
          (isWeekend
            ? "text-red-600/35 dark:text-red-400/35"
            : "text-muted-foreground/50"),
        modifiers.disabled &&
          "pointer-events-none text-muted-foreground/30 opacity-100 hover:!bg-transparent",
        className,
      )}
      {...props}
      disabled={modifiers.disabled}
    />
  )
}

export { Calendar, CalendarDayButton }
