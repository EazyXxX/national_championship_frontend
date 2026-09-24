"use client";

import { useEffect } from "react";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  holdNavigationVeil,
  releaseNavigationVeil,
} from "@/shared/ui/navigation-veil";

/**
 * Каркас рабочей доски админ-панели (этапы/бои/ковры/взвешивание/сетки/
 * статистика/награждение): заголовок + подсказка + панель действий + таблица
 * (на мобильных — карточки). Рисуется вместо центрированного спиннера, чтобы
 * убрать резкий перескок «спиннер → контент».
 *
 * Пока скелетон смонтирован, данные раздела ещё грузятся — он держит переходную
 * шторку (hold), чтобы пользователь не видел промежуточные кадры. Готовность
 * контента снимает шторку: скелетон размонтируется (release в cleanup-е) и
 * раздел вызывает hideNavigationVeil() — прямой или через VeilGate. Пару
 * hold/release можно вызвать и без видимой шторки — это безопасно.
 */
export function AdminBoardSkeleton() {
  useEffect(() => {
    holdNavigationVeil();
    return () => releaseNavigationVeil();
  }, []);

  return (
    <div aria-busy="true" aria-label="Загрузка">
      <div className="mb-6">
        <Skeleton className="mb-2 h-8 w-64 sm:h-9" />
        <Skeleton className="h-4 w-full max-w-xl" />
        <Skeleton className="mt-2 h-4 w-full max-w-md" />
      </div>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex gap-1.5">
          <Skeleton className="h-8 w-20 rounded-md" />
          <Skeleton className="h-8 w-20 rounded-md" />
          <Skeleton className="h-8 w-20 rounded-md" />
        </div>
        <Skeleton className="h-9 w-28 rounded-md sm:ml-auto" />
      </div>
      {/* Мобильные карточки */}
      <div className="space-y-2 lg:hidden">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-16 w-full rounded-lg" />
        ))}
      </div>
      {/* Десктопная таблица */}
      <div className="hidden lg:block overflow-hidden rounded-lg border">
        {Array.from({ length: 10 }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 border-b px-4 py-3 last:border-b-0"
          >
            <Skeleton className="h-4 w-10 shrink-0" />
            <Skeleton className="h-4 w-36 shrink-0" />
            <Skeleton className="h-4 min-w-16 flex-1" />
            <Skeleton className="h-4 w-14 shrink-0" />
            <Skeleton className="h-4 w-28 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
