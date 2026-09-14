import { getQueryClient } from "./queryClient";

/**
 * Прогревает кэш TanStack Query до монтирования целевой страницы
 * (вызывается из обработчиков наведения/фокуса/тапа по ссылке).
 *
 * Используем `ensureQueryData`, а не `fetchQuery`: если данные для этого
 * ключа уже есть в кэше и не устарели — запрос не дублируется, страница
 * смонтируется мгновенно без мигания скелетона.
 *
 * Ошибки префетча намеренно глотаются: это «прогрев» — если запрос упал
 * (сеть/401), целевую страницу это не сломает, она обработает ошибку сама.
 */
export function prefetchQuery<T>(
  queryKey: readonly unknown[],
  queryFn: () => Promise<T>,
): void {
  const client = getQueryClient();
  client
    .ensureQueryData({
      queryKey,
      queryFn,
      staleTime: 60_000,
    })
    .catch(() => {
      /* ignore prefetch errors */
    });
}
