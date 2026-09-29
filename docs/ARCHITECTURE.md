# Архитектура проекта — National Championship Frontend

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · TanStack Query · Zustand · Sonner

## 1. Обзор

Проект построен по методологии **Feature-Sliced Design (FSD)** с адаптацией под Next.js App Router.
Слои FSD здесь следующие (сверху вниз по направлению зависимостей):

```
app/          → Next.js маршрутизация (страницы-роуты, layout'ы)
widgets/      → крупные самодостаточные блоки интерфейса (композитные компоненты экранов)
features/     → пользовательские сценарии (auth, theme, manage-event)
entities/     → бизнес-сущности предметной области (event, participant, user, bracket, award)
shared/       → переиспользуемый код без привязки к бизнес-логике (ui-kit, api, hooks, lib, config)
```

**Ключевое правило импортов (межслойное):** слой может импортировать только из слоёв, _ниже_ него:
`app → widgets → features → entities → shared`. Импорты в обратную сторону и «вбок» запрещены.
Внутри одного слоя сегменты не импортируют друг друга напрямую — только через публичный API (`index.ts`).

## 2. Почему `widgets`, а не `components`

В терминах FSD **widgets — это слой композиции**: самодостаточные блоки интерфейса, которые
объединяют данные из entities/features в законченный раздел экрана (`WeighingBoard`,
`BracketAdmin`, `EventCatalog`…). Слоя `components` в FSD не существует; называть этот слой
`components` считалось бы анти-паттерном, потому что он смешивает понятия:

- **`shared/ui`** — атомарные/молекулярные презентационные компоненты без бизнес-контекста
  (`Button`, `Modal`, `Card`, `SearchInput`…). Именно это в классической терминологии
  называется "components".
- **`widgets`** — композиционные блоки экрана с состоянием и логикой.

Такое разделение сохранено сознательно и соответствует канонам FSD. Практическое правило
при сомнениях, куда положить код: если блок знает о бизнес-сущностях и собирает их в
законченный кусок экрана — это `widgets` (или `features`, если он реализует переиспользуемый
пользовательский сценарий); если его можно скопировать в любой другой проект как есть — это
`shared/ui`.

## 3. Слои и ответственность

### `app/` — маршрутизация

Содержит только файлы Next.js (`page.tsx`, `layout.tsx`). Страницы — тонкие обёртки:
рендерят соответствующий widget. Бизнес-логики в `app` быть не должно.

```
app/(main)/            публичная часть (события, профиль, аккаунт)
app/(main)/admin/      админ-панель судьёй (внутри публичного layout)
app/admin/             администраторский layout с боковым меню
```

### `widgets/` — композиционные блоки интерфейса

Каждый widget — папка со стандартной внутренней структурой:

```
widgets/WeighingBoard/
├── index.ts               публичный API (экспорт наружу только отсюда)
├── ui/                    презентационные компоненты widget'а
└── model/                 состояние, хуки, чистая бизнес-логика widget'а
```

Перечень: `Header`, `Footer`, `AdminSidebar`, `AdminChrome`, `EventCatalog`, `EventPage`,
`EventParticipants`, `EventManagement`, `JudgeEvents`, `WeighingBoard`, `AwardsBoard`,
`FightsBoard`, `FightDesk`, `MatsBoard`, `BracketAdmin`, `AdminUsers`, `UserProfile`,
`AccountProfile`.

### `features/` — пользовательские сценарии

Переиспользуемые фичи с собственной моделью:

| Фича                    | Ответственность                                          |
| ----------------------- | -------------------------------------------------------- |
| `features/auth`         | вход, регистрация, восстановление сессии, hydrate токена |
| `features/theme`        | переключение и хранение темы (next-themes)               |
| `features/manage-event` | сценарий управления событием админом                     |

Структура аналогична widget'ам: `ui/`, `model/`, публичный `index.ts`.

### `entities/` — бизнес-сущности

Инкапсулируют работу с одной сущностью API и её отображение:

```
entities/participant/
├── api/        API-функции и react-query хуки (participants, categories, competitionRegistrations)
├── model/      типы DTO, константы (DISCIPLINES), хуки сущности
└── index.ts    публичный API
```

Сущности: `user` (профили, права, публичный профиль), `event` (события, регистрации, взвешивание),
`participant` (участники, весовые категории, регистрации на соревнование), `bracket` (сетки),
`award` (награды).

**Правило:** компоненты не обращаются к `fetch` напрямую — только через API-функции и хуки
сущностей (`useEvent`, `useCompetitionRegistrations`, `findWeightCategory`…).

### `shared/` — переиспользуемая инфраструктура

| Сегмент                     | Содержимое                                                                                                                                                              |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `shared/ui`                 | UI-kit: button, card, modal, confirm-modal, table, select, date-picker, loader, notify (sonner), search-input, skeleton и т.д.                                          |
| `shared/api`                | HTTP-клиент (`http.ts` c `ApiError`), реестр эндпоинтов (`endpoints.ts`)                                                                                                |
| `shared/config`             | Константы приложения: базовый URL API (`api.ts`), layout, org                                                                                                           |
| `shared/hooks`              | Универсальные React-хуки: `useAsyncResource`, `useMediaQuery`, `useSwipeGallery`, drag-dismiss и др.                                                                    |
| `shared/lib`                | Утилиты: `cn`, форматирование дат, валидация, `query/` (queryClient, ключи запросов, mapQuery), `auth/` (zustand-стор аутентификации, getToken, AuthHydrator), `media/` |
| `shared/config/globals.css` | Дизайн-токены Tailwind 4 (тема, цвета)                                                                                                                                  |

## 4. Паттерны, применяемые в кодовой базе

1. **Feature-Sliced Design** — слоистая архитектура с направлением зависимостей сверху вниз
   и публичными API (`index.ts`) на каждом слое/сегменте.
2. **Custom hooks как model-слой.** Вся логика widget'а выносится из JSX в хук
   `model/use<Feature>.ts`, возвращающий готовое состояние и обработчики
   (см. `widgets/WeighingBoard/model/use-weighing-board.ts`). Компонент в `ui/` остаётся
   презентационным и читается как разметка.
3. **Server State — TanStack Query.** Данные API загружаются react-query хуками из `entities/*/api`;
   ключи запросов централизованы в `shared/lib/query/keys.ts`, клиент — в `queryClient.ts`.
   Плюсы: кэш, рефетч (`refetch`), статус `loading` из коробки.
4. **Client State — Zustand.** Глобальное состояние, зависящее от клиента (аутентификация —
   `shared/lib/auth/auth.store.ts`), хранится в сторе; серверные данные в сторе не дублируются.
5. **Обёртки над Radix UI.** Компоненты `shared/ui` — стилизованные обёртки Radix primitives
   (dialog, select, popover…), что даёт доступность «из коробки» и единый стиль.
6. **Композиция через `children`/слоты.** Модальные окна (`Modal`, `ConfirmModal`) принимают
   `title`, `footer`, `children` — виджет собирает их из своих элементов.
7. **Публичный API сегмента.** Наружу экспортируется только `index.ts`; внутренние файлы
   (`ui/…`, `model/…`) считаются приватными. Это позволяет рефакторить внутренности безопасно.
8. **Единая обработка ошибок API.** Все сетевые ошибки приводятся к `ApiError` в `shared/api/http.ts`;
   UI-уведомления — через `notify.error/success` (sonner).
9. **Тонкие маршруты.** `app/**/page.tsx` — 3–6 строк: импорт widget'а и рендер.
10. **Чистые функции-хелперы.** Сериализация/валидация форм и доменные вычисления
    (`model/athlete.ts`, `lib/*.ts`) вынесены в отдельные модули, покрываются типами и
    переиспользуются между формами.

## 5. Структура widget'а — эталон

```
widgets/SomeBoard/
├── index.ts                  export { default as SomeBoard } from "./ui/SomeBoard";
├── ui/
│   ├── SomeBoard.tsx         презентация: JSX + вызов model-хука
│   ├── some-table.tsx        дочерние презентационные компоненты
│   └── some-form-fields.tsx
└── model/
    ├── use-some-board.ts     корневой хук: состояние, запросы, обработчики
    ├── filter.ts             чистые функции фильтрации/сортировки
    ├── use-id-doc-status.ts  узкие специализированные хуки
    └── athlete.ts            типы форм, валидация, сериализация
```

Правила:

- **ui-файл не содержит бизнес-логики**: только рендер, передачу `props` и вызовы обработчиков.
- **model-хук не знает о JSX**: возвращает данные и колбэки, не возвращает разметку.
- Переиспользуемые «ниже widget'а» хуки (например, infinite scroll) поднимаются в `shared/hooks`,
  если они нужны более чем одному widget'у; widget-специфичные остаются в `model/`.

## 6. Соглашения

- **Именование файлов:** компоненты — `PascalCase.tsx` либо `kebab-case.tsx` (для составных
  частей widget'а допускается kebab-case), хуки — `use-*.ts`, утилиты — `camelCase.ts`.
- **Импорты React:** в `shared/ui` и вендоренном коде (shadcn/Radix-обёртки) используется
  неймспейс-стиль `import * as React from "react"` + `React.forwardRef`/`React.ComponentProps` —
  так принято в апстриме shadcn, не переписываем. В прикладном коде (`widgets`, `features`)
  — именованные импорты: `import { useState, useEffect } from "react"`.
  Импортировать React ради JSX самого по себе не нужно (jsx: automatic).
- **Типы API:** DTO приходят из `entities/*/model/types.ts`; в виджетах допускается локальный
  алиас (`type CompetitionRegistrationDto as CompetitionRegistration`).
- **`"use client"`** — только в файлах, использующих состояние/эффекты/браузерные API.
- **Стили:** Tailwind utility-классы, цветовые токены темы (`text-muted-foreground`,
  `dark:*`); никаких инлайн-стилей и CSS-модулей.
- **Тосты:** `notify.success/error` из `@/shared/ui/notify`.
- **Константы** (эндпоинты, дисциплины, layout) — в `shared/config` и `entities/*/model`,
  не хардкодятся в компонентах.

## 7. Добавление новой страницы — чеклист

1. Создать роут `app/(main)/<route>/page.tsx`, который рендерит widget.
2. Widget — в `widgets/<Name>/` со структурой из §5 и публичным `index.ts`.
3. Если нужна новая сущность API — хуки и DTO в `entities/<entity>/{api,model}`,
   экспорт через `index.ts`.
4. Универсальные хуки/утилиты — в `shared/hooks` / `shared/lib`; UI-kit элементы — в `shared/ui`.
5. Проверить направление импортов (§1) и прогнать `npm run lint` и `npx tsc --noEmit`.

## 8. Актуальность данных (поллинг vs real-time)

Проект — чистый REST (без WebSocket/SSE), актуальность данных на досках держится комбинацией
TanStack Query фич, а не отдельным real-time слоем. Это осознанный выбор под текущий масштаб
(один процесс, десятки одновременных зрителей на матч), не временная затычка.

**Механизм:**

1. **`refetchOnWindowFocus: true`** глобально (`shared/lib/query/queryClient.ts`) — данные
   подтягиваются при возврате фокуса на вкладку, без опроса в фоне.
2. **`refetchInterval` точечно на "живых" досках**, интервал подобран под то, как быстро там
   меняются данные, и под общий rate-limit бэкенда (120 req/min на IP):
   - `FightDesk` (пульт судьи) — бой 3с, ковёр/сетка 5с (самое частое обновление, но и самый
     узкий круг пользователей на конкретный ковёр);
   - `FightsBoard`/`MatsBoard` — бои/ковры 10с, событие 30с;
   - `WeighingBoard`/`EventStatsBoard` — заявки/событие/статистика 30с.
     Хук — `useBracketsByEvent`/аналоги в `entities/*`, интервал передаётся как опция `useQuery`,
     не собственный `setInterval` в компоненте.
3. **Бэкенд**: опрашиваемые GET-эндпоинты помечены `@SkipThrottle()` (`fights`, `events`, `mats`,
   `brackets`, `eventRegistrations`, `competitionRegistrations` — см. `nc_nest_backend`), иначе
   поллинг нескольких досок одновременно упирался бы в общий лимит троттлинга.
4. **Prefetch при навигации** (`shared/lib/query/prefetch.ts`, `entities/event/model/prefetchEvent.ts`)
   — карточка события прогревает кэш при hover/focus/tap, чтобы переход на `/events/:id` не
   показывал скелетон на уже посещённых данных.

**Почему не SSE/WebSocket:** задержка в 3–30с достаточна для текущего продукта (не боевой
таймер, отображаемый зрителям посекундно — это отдельный клиентский таймер на `FightDesk`,
не сетевой поллинг). SSE рассматривается как опциональный следующий шаг **только если**
понадобится задержка <2–3с — план и обоснование в `docs/ROADMAP.md` §3.

## 9. Известные шумы инструментов (не являются ошибками проекта)

- **Turbopack (dev):** предупреждение
  `Specified module format (CommonJs) is not matching the module format of the source code`
  с путём вида `.../WeighingBoard.tsx/proxy.cjs`.
  Это внутренний виртуальный модуль Turbopack (React Refresh/HMR прокси для dev-режима),
  а не файл репозитория. На `next build` и работу приложения не влияет — можно игнорировать.
  Проверка: `npx next dev -p 4001` без `--turbopack` — предупреждение отсутствует.
