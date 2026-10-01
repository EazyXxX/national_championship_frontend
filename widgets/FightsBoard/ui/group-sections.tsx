"use client";

import { useState } from "react";
import { isRunningStatus } from "@/entities/bracket";
import { cn } from "@/shared/lib/utils";
import { TableCell, TableRow } from "@/shared/ui/table";
import type { FightGroupNode } from "../model/group-fights";
import type { FightsColumnVisibility } from "../model/display-prefs";
import { FightMobileCard, FightRow } from "./fight-rows";

/** Раскрывающаяся группа в десктопной таблице (primary → secondary). */
export function GroupSection({
  group,
  level,
  eventId,
  canOpenDesk,
  columns,
  colSpan,
}: {
  group: FightGroupNode;
  level: "primary" | "secondary";
  eventId: string;
  canOpenDesk: boolean;
  columns: FightsColumnVisibility;
  colSpan: number;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const liveCount = group.fights.filter((f) => isRunningStatus(f.status)).length;
  const isPrimary = level === "primary";
  const children = group.children;

  if (!isPrimary) {
    return (
      <>
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={colSpan} className="px-4 py-1.5">
            <span
              className="block truncate text-xs font-medium text-muted-foreground"
              title={[group.title, group.subtitle].filter(Boolean).join(" · ")}
            >
              {group.title}
              {group.subtitle ? (
                <span className="font-normal"> · {group.subtitle}</span>
              ) : null}
            </span>
          </TableCell>
        </TableRow>
        {group.fights.map((fight) => (
          <FightRow
            key={fight.id}
            fight={fight}
            eventId={eventId}
            canOpenDesk={canOpenDesk}
            columns={columns}
          />
        ))}
      </>
    );
  }

  return (
    <>
      <TableRow
        className="cursor-pointer border-t-2 select-none hover:bg-muted/40"
        onClick={() => setCollapsed((v) => !v)}
        title={collapsed ? "Развернуть" : "Свернуть"}
      >
        <TableCell colSpan={colSpan} className="bg-muted/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <svg
              viewBox="0 0 24 24"
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform",
                collapsed && "-rotate-90",
              )}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
            <span className="flex min-w-0 flex-1 items-baseline gap-2">
              <span className="truncate text-sm font-semibold">
                {group.title}
              </span>
              {group.subtitle ? (
                <span
                  className="truncate text-xs font-normal text-muted-foreground"
                  title={group.subtitle}
                >
                  {group.subtitle}
                </span>
              ) : null}
            </span>
            {liveCount > 0 && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                идёт: {liveCount}
              </span>
            )}
            <span className="text-xs font-normal text-muted-foreground">
              боёв: {group.fights.length}
            </span>
          </div>
        </TableCell>
      </TableRow>
      {collapsed
        ? null
        : children && children.length > 0
          ? children.map((child) => (
              <GroupSection
                key={child.key}
                group={child}
                level="secondary"
                eventId={eventId}
                canOpenDesk={canOpenDesk}
                columns={columns}
                colSpan={colSpan}
              />
            ))
          : group.fights.map((fight) => (
              <FightRow
                key={fight.id}
                fight={fight}
                eventId={eventId}
                canOpenDesk={canOpenDesk}
                columns={columns}
              />
            ))}
    </>
  );
}

/** Раскрывающаяся группа в мобильном списке карточек. */
export function GroupMobileSection({
  group,
  eventId,
  canOpenDesk,
  columns,
}: {
  group: FightGroupNode;
  eventId: string;
  canOpenDesk: boolean;
  columns: FightsColumnVisibility;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const liveCount = group.fights.filter((f) => isRunningStatus(f.status)).length;
  const children = group.children;

  return (
    <div className="space-y-1.5">
      {/* Заголовок группы — разделитель, а не карточка: у бойцов и боёв плашки
          с рамкой и заливкой, и такая же плашка у категории читалась как ещё
          один элемент списка. Здесь только линия снизу, капса нет, подпись
          той же насыщенности, что и названия в карточках. */}
      <button
        type="button"
        className="flex w-full items-center gap-1.5 border-b border-border pb-1.5 pt-0.5 text-left"
        onClick={() => setCollapsed((v) => !v)}
        aria-expanded={!collapsed}
      >
        <svg
          viewBox="0 0 24 24"
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform",
            collapsed && "-rotate-90",
          )}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
        {/* Категория в две строки: вес и пол сверху, дисциплина и возраст — тихой
            второй строкой. Одной строкой подпись обрезалась, и оставалось
            непонятное «Traditional Pankration · Adults (18+) (18…». */}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">
            {group.title}
          </span>
          {group.subtitle ? (
            <span
              className="block truncate text-xs text-muted-foreground"
              title={group.subtitle}
            >
              {group.subtitle}
            </span>
          ) : null}
        </span>
        {liveCount > 0 ? (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
            идёт: {liveCount}
          </span>
        ) : null}
        <span className="shrink-0 text-xs text-muted-foreground">
          боёв: {group.fights.length}
        </span>
      </button>
      {collapsed
        ? null
        : children && children.length > 0
          ? children.map((child) => (
              <div key={child.key} className="space-y-1.5 pt-1">
                {/* Подзаголовок — одна строка без капса: название категории в
                    капсе занимало две строки и выглядело как «каша». Целиком
                    текст — во всплывающей подсказке. */}
                <p className="px-1 text-xs font-medium text-muted-foreground">
                  <span className="block truncate" title={child.title}>
                    {child.title}
                  </span>
                  {child.subtitle ? (
                    <span
                      className="block truncate font-normal"
                      title={child.subtitle}
                    >
                      {child.subtitle}
                    </span>
                  ) : null}
                </p>
                {child.fights.map((fight) => (
                  <FightMobileCard
                    key={fight.id}
                    fight={fight}
                    eventId={eventId}
                    canOpenDesk={canOpenDesk}
                    columns={columns}
                  />
                ))}
              </div>
            ))
          : group.fights.map((fight) => (
              <FightMobileCard
                key={fight.id}
                fight={fight}
                eventId={eventId}
                canOpenDesk={canOpenDesk}
                columns={columns}
              />
            ))}
    </div>
  );
}
