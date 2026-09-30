import { PageLoading } from "@/shared/ui/page-loading";

/**
 * Граница загрузки админки: обвязка (`AdminChrome` — шапка, сайдбар, подвал)
 * приходит из `admin/layout.tsx` и не размонтируется при переходе между
 * разделами, поэтому грузится только содержимое `main`.
 *
 * `min-h-[60vh]` вместо `flex-1`: этот fallback рендерится внутри grid-ячейки
 * обвязки, где растяжение по `flex` не работает.
 */
export default function AdminLoading() {
  return <PageLoading className="min-h-[60vh]" />;
}
