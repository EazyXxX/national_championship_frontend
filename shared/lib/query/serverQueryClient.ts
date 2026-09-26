import { cache } from "react";
import { getQueryClient } from "./queryClient";

/**
 * QueryClient для Server Components (App Router).
 *
 * React `cache()` даёт один экземпляр на HTTP-запрос: без этого повторный
 * рендер Server Component (ретраи Next) создавал бы новый клиент и
 * перезапрашивал бы данные. `getQueryClient` на сервере и так возвращает
 * новый клиент на каждый вызов — здесь он просто фиксируется за запросом.
 */
export const getServerQueryClient = cache(() => getQueryClient());
