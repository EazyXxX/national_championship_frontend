# National Championship — Frontend

Next.js-приложение турнирной платформы (панкратион / единоборства): каталог событий, регистрация участников, взвешивание, сетки боёв, судейство, награды, админка. Соседний репозиторий-бэкенд — `nc_nest_backend` (NestJS REST API), см. раздел «Связанный репозиторий» ниже.

## Стек

Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · shadcn/ui (`new-york`, Radix primitives) · TanStack Query · Zustand · react-hook-form + zod · Sonner · lucide-react.

## Команды

```bash
yarn dev            # next dev -p 4001 --turbopack → http://localhost:4001
yarn build           # next build
yarn start           # next start (прод-сборка)
yarn lint            # eslint .
npx tsc --noEmit     # проверка типов (в проекте нет отдельного скрипта typecheck)
```

Пакетный менеджер — **yarn** (`packageManager` в package.json, `yarn.lock` в корне). Автотестов в проекте пока нет (в `package.json` нет скрипта `test`) — см. агент `frontend-test-engineer`, если ставится задача завести тесты.

## Архитектура: Feature-Sliced Design

Проект построен по **FSD**, адаптированной под Next.js App Router. Полная спецификация — `docs/ARCHITECTURE.md`, обязательно прочитать перед структурными изменениями. Коротко:

```
app/          Next.js роутинг: только page.tsx/layout.tsx, рендерят widget, без бизнес-логики
widgets/      композиционные блоки экрана (WeighingBoard, BracketAdmin, EventCatalog, FightDesk…)
features/     переиспользуемые пользовательские сценарии (auth, theme, manage-event)
entities/     бизнес-сущности API (event, participant, user, bracket, award)
shared/       ui-kit, http-клиент, хуки, lib, config — без бизнес-логики
```

**Правило импортов:** слой импортирует только из слоёв ниже (`app → widgets → features → entities → shared`), вбок и вверх — запрещено. Внутрь слайса — только через публичный `index.ts`. Это не просто конвенция — правило **зашито в ESLint** (`no-restricted-imports` в `eslint.config.mjs`, по одному блоку правил на каждый слой), `yarn lint` реально падает при нарушении.

`shared/ui` — атомарные презентационные компоненты (Button, Modal, Card…). `widgets` — композиция entities/features в законченный раздел экрана. Слоя `components` в FSD нет и заводить его не нужно.

Каждый widget/feature — папка `index.ts` (публичный API) + `ui/` (презентация) + `model/` (хук `use-<name>.ts` с состоянием/запросами/обработчиками, без JSX). UI-файл не содержит бизнес-логики, model-хук не знает о JSX.

## Конвенции

- **Server state** — TanStack Query, хуки в `entities/*/api`; ключи запросов централизованы в `shared/lib/query/keys.ts`, клиент — `shared/lib/query/queryClient.ts`.
- **Client state** — Zustand, только то, что реально клиентское (например `shared/lib/auth/auth.store.ts`); серверные данные в сторе не дублируются.
- **HTTP-ошибки** — единая `ApiError` из `shared/api/http.ts`; уведомления — `notify.success/error` из `@/shared/ui/notify` (sonner).
- **"use client"** — только там, где реально нужны состояние/эффекты/браузерные API.
- **Импорты React** — в `shared/ui` и shadcn/Radix-обёртках используется `import * as React from "react"` (апстрим-стиль shadcn, не переписывать); в прикладном коде (`widgets`, `features`) — именованные импорты.
- **Стили** — только Tailwind utility-классы и токены темы (`text-muted-foreground`, `dark:*`); никаких инлайн-стилей и CSS-модулей.
- **Файлы** — компоненты `PascalCase.tsx` либо `kebab-case.tsx`, хуки `use-*.ts`, утилиты `camelCase.ts`.
- **Роуты тонкие** — `app/**/page.tsx` — 3–6 строк, только рендер widget'а.

Чек-лист добавления новой страницы/фичи — `docs/ARCHITECTURE.md` §7 (или скилл `add-fsd-feature`).

## Известные ложные срабатывания

Предупреждение Turbopack (dev) `Specified module format (CommonJs) is not matching...` с путём `.../<Widget>.tsx/proxy.cjs` — внутренний виртуальный модуль HMR-прокси Turbopack, не файл репозитория, на билд и работу приложения не влияет. Не пытаться «чинить».

## Git

Не добавлять `Co-authored-by: Cursor <cursoragent@cursor.com>` в коммиты (см. `.cursor/rules/no-cursor-coauthor.mdc`) — если хук или окружение подставили трейлер, переписать коммит и убрать строку до завершения работы.

## Связанный репозиторий: nc_nest_backend

API — NestJS + Fastify + TypeORM + PostgreSQL, лежит рядом: `D:\Работа\nc_nest_backend`. Базовый URL задаётся `NEXT_PUBLIC_API_BASE_URL` (по умолчанию бэкенд слушает `http://localhost:3000`, фронт — `http://localhost:4001`). Подтверждение email, роли (`admin`/`registrar`/`judge`/`superAdmin`), rate-limit на auth-ручках — всё реализовано на бэкенде; фронт только вызывает контракт. При работе над фичей, которая требует нового или изменённого API-эндпоинта — сверяться (а лучше открывать параллельно) с бэкендом, а не додумывать контракт. Swagger бэкенда: `http://localhost:3000/api`.

## Подключённые агенты

- **fsd-nextjs-mentor** — архитектурные решения, ревью на соответствие FSD, паттерны Next.js/TanStack Query/Zustand, дебаг.
- **frontend-test-engineer** — всё, что касается тестов (в т.ч. первичная настройка тестового стека — в проекте тестов пока нет).
