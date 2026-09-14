# Roadmap — актуальность данных и производительность

> Репозитории: `national_championship_frontend`, `nc_nest_backend` (`D:\Работа\nc_nest_backend`).
> Актуализировано: 2026-09-14. Заменяет черновик `National_Championship_roadmap.md` (лежал вне репозиториев на Desktop) — тот файл смешивал уже закоммиченную работу с открытыми пунктами; здесь только актуальное состояние.

## Сделано (для истории, не трогать)

- **Frontend**, коммит `fa5e161` — full TanStack Query migration: prefetch карточки события при hover/focus/tap, `EventPage`/`UserProfile` на `useQuery`, кэш `/auth/me` в localStorage (`entities/user/model/meSnapshot.ts`), `refetchOnWindowFocus: true` глобально, поллинг досок (Бои 3–10с, Ковры 5–10с, Взвешивание/Статистика 30с), `useAsyncResource` полностью удалён, единые admin-скелетоны (`shared/ui/admin-board-skeleton.tsx`).
- **Frontend**, коммит `6d8ecff` — `AwardsBoard` и `EventParticipants` тоже переведены на `AdminBoardSkeleton` (оставались на старом центрированном `Loader`, пункт 3 их не затронул).
- **Backend**, коммит `282edc4` — `@SkipThrottle()` на всех опрашиваемых GET-эндпоинтах (`fights`, `events`, `mats`, `brackets`, `eventRegistrations`, `competitionRegistrations` — 15 мест в 6 контроллерах), чтобы поллинг не упирался в общий лимит 120 req/min.

Обе стороны проверены: `git status` чистый, код соответствует описанному.

## Открытые пункты (по приоритету)

### 1. ✅ Актуализировать `docs/ARCHITECTURE.md` — стратегия актуальности данных
Документ пока не описывает, почему выбран поллинг + focus-refetch вместо WebSocket/SSE и какие интервалы у каких досок. Сделано в этой же сессии — см. §9 `docs/ARCHITECTURE.md`.

### 2. ✅ Частично закрыто (2026-09-14) локальным смоук-тестом; прод-часть остаётся
Локально (dev, demo-сид) через headless-браузер: вход `admin@demo.local`, доска «Бои» события «Кубок Дона 2026», сетевой лог за 38с окна без навигации/ручного обновления. Результат: 3 запроса к `/events/:id/fights`, интервалы между ними 10051мс и 10040мс (совпадает с закодированным `refetchInterval: 10_000`), все статусы `200`, ни одного `429`, без визуального мигания. Это подтверждает сам механизм (поллинг идёт по расписанию, `@SkipThrottle()` работает), но **не** заменяет реальный прод-сценарий: тест не проверял конкурентную нагрузку нескольких одновременных админов/судей на один event, только один клиент. Живой сценарий «судья меняет счёт на пульте → админ видит без F5» тоже не проверялся напрямую — доступные demo-бои в БД уже доиграны вручную (`actualStartTime`/`judgeDecision` заполнены), а `reopen` каскадно откатывает продвижение по сетке (`retractAdvancement`), так что трогать их ради теста рискованно без явного согласия на порчу демо-данных. Если понадобится: либо завести отдельный один-шаговый тестовый бой без затрагивания существующей сетки, либо просто довериться коду (`updateScores` вызывается из `FightDesk` тем же путём, что и в проверенном механизме, — сам PATCH не тестировался живьём).
Прод-часть (реальная конкурентная нагрузка, `429` под трафиком) остаётся открытой — актуально только когда появится прод-трафик.

### 3. (Опционально, только если продукту нужна задержка <2–3с) Real-time через SSE
Сейчас это чистый REST + поллинг, и для масштаба турнира (один процесс, несколько десятков одновременных зрителей на матч) это осознанно достаточно. Если станет мало:

**Backend:**
- `@Sse('events/:eventId/stream')`-контроллер, `Observable` из `rxjs Subject` (входит в Nest, новых зависимостей не требует);
- эмитить события из мутаций `fights.service` (start/pause/resume/complete/decision/scores/reopen), `events.service` (start/end/confirmWeighing), `mats.service` (assignJudge/create) — payload вида `{ type: 'fight.updated', fightId, eventId }`;
- `@SkipThrottle()` на SSE-эндпоинте; `Authorization` передать через query-параметр или cookie (`EventSource` не умеет кастомные заголовки) — **следить, чтобы токен в URL не утёк в логи/error-репорты**;
- при масштабировании на несколько инстансов — заменить in-process `Subject` на Postgres `LISTEN`/`NOTIFY` или Redis pub/sub (контракт для клиента не меняется).

**Frontend:**
- `useEventSourceStream(eventId)` → на каждое сообщение `queryClient.setQueryData(...)` по соответствующему ключу (`queryKeys.fights.*` / `events.detail` / `mats.*`);
- `onerror`/reconnect → `invalidateQueries` (ресинк) с экспоненциальным ретраем;
- FightsBoard/MatsBoard/FightDesk — поллинг оставить резервным (30–60с) или только `refetchOnWindowFocus`.

Полное дублирование этого пункта — `docs/ROADMAP.md` в `nc_nest_backend`.

### 4. (Опционально, только под SEO-задачу) SSG/ISR для публичных страниц
Каталог `/`, `/events/[id]`, `/profile/[id]` — все на `auth: false`. Реализация: `generateStaticParams` + `revalidate` (ISR) в серверном компоненте либо серверный prefetch + `HydrationBoundary`. Админ/судейские экраны остаются client-only — туда SSR не нужен. Не начинать без явной SEO-задачи от продукта.

### 5. ✅ ЗАКРЫТО (2026-09-14) — не как планировалось
Изначально планировался route-level `loading.tsx` для `/admin/[id]/...`. При реализации выяснилось, что это дало бы ~нулевой эффект: все admin-widgets — client component'ы, управляющие своим loading-состоянием через флаг TanStack Query, а не через React Suspense, поэтому `loading.tsx` покрыл бы только загрузку JS-чанка, а не реальное ожидание данных. Вместо этого нашли и закрыли реальный источник мигания: `AwardsBoard` и `EventParticipants` всё ещё использовали старый центрированный `Loader` (пункт 3 их не затронул) — переведены на `AdminBoardSkeleton`, коммит `6d8ecff`. `EventAdminOverview` (дашборд-чеклист этапов, свой `@/shared/ui/loader`) и `FightDesk` (консоль одного боя, спиннер `Loader2` из `lucide-react` напрямую — не тот же компонент, что у остальных) сознательно оставлены как есть — их форма не табличная, `AdminBoardSkeleton` туда не подходит визуально.

## Как проверять изменения

- **Frontend:** `npx tsc --noEmit` → `npx eslint .` → `npx next build`.
- **Backend:** `npm run build` (nest build + tsc) → `npm run lint`.
