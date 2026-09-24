"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/modal";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Switch } from "@/shared/ui/switch";
import { cn } from "@/shared/lib/utils";
import {
  BASE_COLUMNS,
  DEFAULT_FIGHTS_DISPLAY_PREFS,
  FLAT_ONLY_COLUMNS,
  GROUP_BY_OPTIONS,
  mobileColumnOptions,
  type FightsColumnId,
  type FightsDisplayPrefs,
  type FightsGroupBy,
} from "../model/display-prefs";

type ViewPrefsProps = {
  prefs: FightsDisplayPrefs;
  onGroupByChange: (groupBy: FightsGroupBy) => void;
  onColumnChange: (id: FightsColumnId, visible: boolean) => void;
  onReset: () => void;
  className?: string;
};

/**
 * Одна настройка отображения: подпись и переключатель. Раньше это были чипы,
 * у которых заливка означала «показано», и по ним не читалось, включена
 * настройка или нет; тумблер с подписью состояния не оставляет двусмысленности.
 */
function ColumnSwitchRow({
  label,
  active,
  onChange,
  className,
  dense,
}: {
  label: string;
  active: boolean;
  onChange: (next: boolean) => void;
  className?: string;
  /** Курсор и узкий поповер: мелкий шрифт и базовый тумблер. */
  dense?: boolean;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <span className={cn("min-w-0 truncate", dense ? "text-xs" : "text-sm")}>
        {label}
      </span>
      <Switch
        checked={active}
        onCheckedChange={onChange}
        aria-label={label}
        // На телефоне тумблер крупнее базового (32×18 px мелко для пальца),
        // размеры кнопок и подписей при этом не меняются.
        className={cn("shrink-0", !dense && "h-6 w-11 [&>span]:size-5")}
      />
    </div>
  );
}

/**
 * Группировка списка боёв — главный структурный переключатель экрана, поэтому на
 * десктопе он всегда на виду (а не спрятан в «Отображение»). На телефоне живёт в
 * шторке «Вид»: судья быстро переключает статус боёв, а раскладку списка меняет
 * редко, и широкий сегмент-контрол в тулбаре только съедал место. Короткие
 * подписи на телефоне, полные — от `sm`.
 *
 * Палитра — как у чипов статусов и «Отображения»: нейтральная рамка и прозрачный
 * фон вместо серой заливки `bg-muted`, которая выделяла контрол на фоне остального
 * тулбара, а выбранный вариант — та же заливка `primary`, что у активного чипа.
 */
export function GroupByControl({
  value,
  onChange,
  className,
}: {
  value: FightsGroupBy;
  onChange: (groupBy: FightsGroupBy) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="Группировка боёв"
      className={cn(
        "flex h-10 min-w-0 items-stretch gap-0.5 rounded-md border border-input bg-transparent p-[3px] sm:h-8",
        className,
      )}
    >
      {GROUP_BY_OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            title={option.label}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-w-0 flex-1 truncate rounded-sm px-2 text-xs font-medium transition-colors sm:flex-none sm:px-3",
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className="sm:hidden">{option.shortLabel}</span>
            <span className="hidden sm:inline">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Расхождение с настройками по умолчанию: точка на кнопке «Вид»/«Отображение»
 * гаснет, только когда всё вернули как было.
 */
function isCustomizedPrefs(prefs: FightsDisplayPrefs): boolean {
  return (
    prefs.groupBy !== DEFAULT_FIGHTS_DISPLAY_PREFS.groupBy ||
    (Object.keys(prefs.columns) as FightsColumnId[]).some(
      (id) => prefs.columns[id] !== DEFAULT_FIGHTS_DISPLAY_PREFS.columns[id],
    )
  );
}

/** Блок переключателей колонок: на телефоне — список, на десктопе — сетка. */
function columnsBlockContent({
  prefs,
  options,
  onColumnChange,
  isPhone,
}: {
  prefs: FightsDisplayPrefs;
  options: { id: FightsColumnId; label: string }[];
  onColumnChange: (id: FightsColumnId, visible: boolean) => void;
  isPhone: boolean;
}) {
  const isFlat = prefs.groupBy === "none";
  const hiddenCount = options.filter((col) => !prefs.columns[col.id]).length;
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">
        {isPhone ? "Что показывать в карточках" : "Колонки"}
      </p>
      <div
        className={cn(
          isPhone
            ? "divide-y divide-border/60 overflow-hidden rounded-xl border bg-card px-3"
            : "grid grid-cols-2 gap-x-4 gap-y-0.5",
        )}
      >
        {options.map((col) => (
          <ColumnSwitchRow
            key={col.id}
            label={col.label}
            active={prefs.columns[col.id]}
            onChange={(next) => onColumnChange(col.id, next)}
            className={isPhone ? "py-2" : "py-0.5"}
            dense={!isPhone}
          />
        ))}
      </div>
      <p className="text-xs leading-snug text-muted-foreground">
        {hiddenCount === 0
          ? "Показаны все данные"
          : isPhone
            ? `Скрыто: ${hiddenCount}. Карточки станут короче`
            : `Скрыто: ${hiddenCount} из ${options.length}`}
        {!isFlat ? ". Ковёр и категория — в заголовках групп." : "."}
      </p>
    </div>
  );
}

/** Иконка настроек с точкой, когда вид отличается от умолчаний. */
function viewIcon(isPhone: boolean, isCustomized: boolean) {
  return (
    <span className="relative inline-flex">
      <SlidersHorizontal
        className={isPhone ? "size-4 sm:size-3.5" : "size-3.5"}
      />
      {isCustomized ? (
        <span
          aria-hidden
          className="absolute -right-1 -top-1 size-2 rounded-full bg-primary"
        />
      ) : null}
    </span>
  );
}

/**
 * Шторка «Вид» для телефона: группировка и колонки в одной шторке, а кнопка
 * стоит в одной строке с чипами статусов (передаётся из FightsBoard). Изменения
 * применяются сразу — как в десктопном поповере, — поэтому кнопка в подвале
 * называется «Закрыть», а не «Готово»: ничего скрытого состояния нет.
 */
export function MobileViewSheet({
  prefs,
  onGroupByChange,
  onColumnChange,
  onReset,
  className,
}: ViewPrefsProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const isCustomized = isCustomizedPrefs(prefs);
  const triggerTitle = isCustomized
    ? "Вид: настройки изменены"
    : "Вид: по умолчанию";
  const columnOptions = mobileColumnOptions(prefs.groupBy);

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-label={triggerTitle}
        title={triggerTitle}
        className={cn("h-10 shrink-0 gap-1.5 px-2.5", className)}
        onClick={() => setSheetOpen(true)}
      >
        {viewIcon(true, isCustomized)}
        Вид
      </Button>
      <Modal
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Вид боёв"
        description="Группировка списка и данные в карточках — изменения применяются сразу."
        sheetUntil="lg"
        // С группировкой контента стало больше — шторка почти во весь экран,
        // чтобы блоки не листались.
        sheetHeightClassName="max-lg:!max-h-[90dvh]"
        footer={
          <Button
            type="button"
            className="w-full sm:w-auto"
            onClick={() => setSheetOpen(false)}
          >
            Закрыть
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              Группировка
            </p>
            <GroupByControl
              value={prefs.groupBy}
              onChange={onGroupByChange}
              // В шторке контрол на всю ширину и высотой 40px даже в альбоме.
              className="w-full sm:h-10"
            />
          </div>
          {columnsBlockContent({
            prefs,
            options: columnOptions,
            onColumnChange,
            isPhone: true,
          })}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="w-full text-muted-foreground"
            disabled={!isCustomized}
            onClick={onReset}
          >
            Сбросить
          </Button>
        </div>
      </Modal>
    </>
  );
}

/**
 * Настройка колонок на планшете и десктопе — поповер. Группировка всегда рядом
 * в тулбаре (см. GroupByControl), поэтому внутри только колонки и сброс.
 */
export function DisplaySettings({
  prefs,
  onColumnChange,
  onReset,
  className,
}: {
  prefs: FightsDisplayPrefs;
  onColumnChange: (id: FightsColumnId, visible: boolean) => void;
  onReset: () => void;
  className?: string;
}) {
  const isFlat = prefs.groupBy === "none";
  const columnOptions = isFlat
    ? [...BASE_COLUMNS, ...FLAT_ONLY_COLUMNS]
    : BASE_COLUMNS;
  const isCustomized = isCustomizedPrefs(prefs);
  const triggerTitle = isCustomized
    ? "Отображение: вид изменён"
    : "Отображение: по умолчанию";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant="outline"
          title={triggerTitle}
          className={cn("gap-1.5", className)}
        >
          {viewIcon(false, isCustomized)}
          Отображение
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-4 p-3">
        {columnsBlockContent({
          prefs,
          options: columnOptions,
          onColumnChange,
          isPhone: false,
        })}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="w-full text-muted-foreground"
          disabled={!isCustomized}
          onClick={onReset}
        >
          Сбросить
        </Button>
      </PopoverContent>
    </Popover>
  );
}
