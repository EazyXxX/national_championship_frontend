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
  type MonthGridProps,
  type MonthProps,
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

function withoutMonthMeta<T extends { calendarMonth?: unknown; displayIndex?: unknown }>(
  props: T,
): Omit<T, "calendarMonth" | "displayIndex"> {
  const rest = { ...props }
  delete rest.calendarMonth
  delete rest.displayIndex
  return rest
}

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
    <div
      className={cn("flex w-full items-center justify-between gap-2", props.className)}
    >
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
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-1.5">
        <Select
          value={currentMonthIndex.toString()}
          onValueChange={handleMonthChange}
        >
          <SelectTrigger
            className="h-8 w-full min-w-0 gap-1 px-2 text-sm *:data-[slot=select-value]:line-clamp-none *:data-[slot=select-value]:overflow-visible *:data-[slot=select-value]:whitespace-nowrap"
          >
            <SelectValue>{months[currentMonthIndex]}</SelectValue>
          </SelectTrigger>
          <SelectContent className="w-[var(--radix-select-trigger-width)] min-w-[var(--radix-select-trigger-width)] max-h-60">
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
          <SelectTrigger
            className="h-8 w-full min-w-0 gap-1 px-2 text-sm *:data-[slot=select-value]:line-clamp-none *:data-[slot=select-value]:overflow-visible *:data-[slot=select-value]:whitespace-nowrap"
          >
            <SelectValue>{currentYear}</SelectValue>
          </SelectTrigger>
          <SelectContent className="w-[var(--radix-select-trigger-width)] min-w-[var(--radix-select-trigger-width)] max-h-60">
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

function LockChromeMonth(props: MonthProps) {
  const { className, children, ...monthProps } = withoutMonthMeta(props)
  const [caption, grid] = React.Children.toArray(children)

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)} {...monthProps}>
      <div className="shrink-0">{caption}</div>
      {grid}
    </div>
  )
}

function LockChromeMonthGrid({
  children,
  className,
  style,
  ...props
}: MonthGridProps) {
  const [weekdays, weeks] = React.Children.toArray(children)
  const tableStyle = { ...style, borderCollapse: "separate" as const, borderSpacing: 0 }
  const scrollerRef = React.useRef<HTMLDivElement>(null)
  const scrollTopRef = React.useRef(0)
  const restoreOnFocusRef = React.useRef(false)

  React.useLayoutEffect(() => {
    const el = scrollerRef.current
    if (!el) return

    const save = () => {
      scrollTopRef.current = el.scrollTop
    }
    const restore = () => {
      if (!restoreOnFocusRef.current) return
      restoreOnFocusRef.current = false
      const top = scrollTopRef.current
      el.scrollTop = top
      requestAnimationFrame(() => {
        el.scrollTop = top
      })
    }

    el.addEventListener("scroll", save, { passive: true })
    el.addEventListener("focusin", restore)
    return () => {
      el.removeEventListener("scroll", save)
      el.removeEventListener("focusin", restore)
    }
  }, [])

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col" {...props}>
      <table className={cn("bg-background", className)} style={tableStyle}>
        {weekdays}
      </table>
      <div
        ref={scrollerRef}
        onPointerDown={() => {
          restoreOnFocusRef.current = true
          scrollTopRef.current = scrollerRef.current?.scrollTop ?? 0
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain [overflow-anchor:none] [scrollbar-width:thin] [scrollbar-color:rgba(0,0,0,0.35)_transparent] dark:[scrollbar-color:rgba(255,255,255,0.35)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-black/35 dark:[&::-webkit-scrollbar-thumb]:bg-white/35 [&::-webkit-scrollbar-track]:bg-transparent"
      >
        <table className={className} style={tableStyle}>
          {weeks}
        </table>
      </div>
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
  lockChrome = false,
  ...props
}: React.ComponentProps<typeof DayPicker> & { lockChrome?: boolean }) {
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
          lockChrome && "flex h-full min-h-0 flex-1 flex-col",
          className,
        )}
        classNames={{
          root: cn(
            "w-full",
            lockChrome && "flex h-full min-h-0 flex-1 flex-col",
            defaultClassNames.root,
          ),
          months: cn(
            "relative flex w-full flex-col",
            lockChrome && "min-h-0 w-full max-w-none flex-1",
            defaultClassNames.months,
          ),
          month: cn(
            "flex w-full flex-col gap-2",
            lockChrome && "min-h-0 flex-1",
            defaultClassNames.month,
          ),
          nav: cn("hidden", defaultClassNames.nav),
          button_previous: cn("hidden", defaultClassNames.button_previous),
          button_next: cn("hidden", defaultClassNames.button_next),
          month_caption: cn(
            "flex h-auto w-full items-center justify-center",
            defaultClassNames.month_caption,
          ),
          month_grid: cn(
            "w-full table-fixed border-separate border-spacing-0",
            defaultClassNames.month_grid,
          ),
          weekdays: cn("w-full", defaultClassNames.weekdays),
          weekday: cn(
            "h-8 w-[14.2857%] select-none bg-background text-center text-sm font-medium text-muted-foreground",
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
          hidden: "invisible pointer-events-none",
          ...classNames,
        }}
        components={{
          ...(components || {}),
          ...(lockChrome
            ? { Month: LockChromeMonth, MonthGrid: LockChromeMonthGrid }
            : {}),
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
  const ref = React.useRef<HTMLButtonElement>(null)
  const preventScrollRef = React.useRef(false)

  React.useEffect(() => {
    if (!modifiers.focused) return
    ref.current?.focus({ preventScroll: preventScrollRef.current })
    preventScrollRef.current = false
  }, [modifiers.focused])

  return (
    <Button
      ref={ref}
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
          "bg-accent font-medium text-foreground",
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
      onPointerDown={(event) => {
        preventScrollRef.current = true
        props.onPointerDown?.(event)
      }}
      onMouseDown={(event) => {
        event.preventDefault()
        props.onMouseDown?.(event)
      }}
    />
  )
}

export { Calendar, CalendarDayButton }
