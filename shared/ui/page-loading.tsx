import { cn } from "@/shared/lib/utils";
import { Loader } from "@/shared/ui/loader";

export interface PageLoadingProps {
  label?: string;
  /**
   * Дополнительные классы контейнера. Нужны там, где загрузка рендерится не в
   * колонке layout-а и `flex-1` не растягивается (например, внутри grid
   * админки): задайте высоту области вручную.
   */
  className?: string;
}

/**
 * Единое состояние загрузки приложения.
 *
 * Смысл: каркас приложения (шапка, основной layout, подвал) остаётся на месте —
 * его рисует layout, который живёт дольше страницы, — а индикатор центрируется в
 * доступной области основного контента. Так переход между страницами и загрузка
 * данных никогда не выглядят как пустой белый экран с одиноким спиннером.
 *
 * Один и тот же компонент используется как fallback маршрута
 * (`app/(main)/loading.tsx`, `app/admin/loading.tsx`) и внутри Suspense на
 * страницах, поэтому в приложении нет нескольких разных «загрузок».
 *
 * `flex-1` рассчитан на контейнер-колонку layout-а: элемент занимает всё место
 * между шапкой и подвалом, подвал не поднимается вверх на пустой странице, а
 * индикатор стоит по центру этой области.
 */
export function PageLoading({
  label = "Загрузка…",
  className,
}: PageLoadingProps) {
  return (
    <div
      aria-busy="true"
      className={cn("flex flex-1 items-center justify-center py-10", className)}
    >
      <Loader size="lg" label={label} />
    </div>
  );
}
