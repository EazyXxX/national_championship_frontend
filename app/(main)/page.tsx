import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { EventCatalog } from "@/widgets/EventCatalog";
import { getEvents } from "@/entities/event";
import { getServerQueryClient, queryKeys } from "@/shared/lib/query";

/** ISR: каталог редко меняется, но должен обновляться хотя бы раз в минуту. */
export const revalidate = 60;

/**
 * Публичный каталог — Server Component с prefetch'ем данных в кэш
 * TanStack Query ещё на сервере. HTML первого ответа уже содержит карточки,
 * а `EventCatalog` продолжает работать как client-виджет: гидрируется из
 * деhydrated-кэша (поллинг, refetchOnWindowFocus).
 *
 * Ошибка запроса не роняет страницу: каталог сам умеет показать
 * BoardError и повторить запрос на клиенте.
 */
export default async function Home() {
  const queryClient = getServerQueryClient();
  await queryClient
    .prefetchQuery({
      queryKey: queryKeys.events.list(),
      queryFn: () => getEvents(),
    })
    .catch(() => {
      /* каталог обработает ошибку на клиенте */
    });

  return (
    // Колонка: загрузка каталога (PageLoading) растягивается на всё место
    // между шапкой и подвалом и стоит по центру этой области.
    <main className="flex flex-1 flex-col">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <EventCatalog />
      </HydrationBoundary>
    </main>
  );
}
