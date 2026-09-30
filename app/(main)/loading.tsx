import { PageLoading } from "@/shared/ui/page-loading";

/**
 * Граница загрузки публичной части: пока грузится следующая страница (или пока
 * сервер считает данные при прямом открытии URL), виден обычный каркас
 * приложения — `Header` и `Footer` из `(main)/layout.tsx` остаются на месте, а
 * индикатор стоит по центру области контента между ними.
 */
export default function MainLoading() {
  return <PageLoading />;
}
