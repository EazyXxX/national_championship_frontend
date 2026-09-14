---
name: add-fsd-feature
description: Use when adding a new page, widget, feature, or entity to the National Championship frontend. Scaffolds the correct Feature-Sliced Design placement and public-API structure, and walks the add-a-page checklist from docs/ARCHITECTURE.md so the result passes yarn lint's import-boundary rules.
---

# Добавление новой фичи/страницы (FSD)

Эта процедура — конкретика из `docs/ARCHITECTURE.md` §2 и §7, собранная в чек-лист. Перед использованием прочитать `docs/ARCHITECTURE.md` целиком, если это первая FSD-задача в сессии.

## 1. Определить слой

Вопрос-тест: **можно ли скопировать этот код в другой проект без изменений?**
- Да → `shared/ui` (презентационный, без бизнес-контекста) или `shared/lib`/`shared/hooks` (утилита/хук общего назначения).
- Нет, это бизнес-сущность API (данные + типы + CRUD-хуки) → `entities/<name>`.
- Нет, это переиспользуемый пользовательский сценарий (не привязан к одному экрану) → `features/<name>`.
- Нет, это законченный композиционный раздел экрана, собирающий entities/features → `widgets/<Name>`.
- Роутинг → `app/**/page.tsx` (только рендер widget'а, без логики).

Если сомнение между `widgets` и `features`: `features` — переиспользуемый сценарий (используется на нескольких экранах, как `auth`), `widgets` — самодостаточный блок конкретного экрана.

## 2. Создать структуру слайса

Для `widgets`/`features`:

```
<layer>/<Name>/
├── index.ts        # публичный API — единственная точка экспорта наружу
├── ui/              # презентационные компоненты, без бизнес-логики
└── model/           # use-<name>.ts — состояние, запросы, обработчики; без JSX
```

Для `entities`:

```
entities/<name>/
├── index.ts
├── api/             # функции + react-query хуки (fetch через shared/api/http)
└── model/           # типы DTO, константы, доменные хуки
```

`index.ts` — единственный файл, который импортируют извне слайса; всё остальное считается приватным (ESLint `no-restricted-imports` это реально проверяет).

## 3. Данные и запросы (если нужна новая сущность API)

1. HTTP-вызовы — через `shared/api/http.ts` (единая обработка `ApiError`), эндпоинты — в реестр `shared/api/endpoints.ts`.
2. React Query хук в `entities/<name>/api/` — используя `useQuery`/`useMutation`.
3. Ключ запроса добавить в `shared/lib/query/keys.ts` (не заводить ключи инлайн в компоненте).
4. Инвалидация кэша после мутаций — через тот же централизованный ключ.

## 4. Model-хук (для widget/feature)

Вся логика — в `model/use-<Name>.ts`: состояние, вызовы `entities/*/api` хуков, обработчики событий. Хук возвращает готовые данные/колбэки, **не знает о JSX**. `ui/<Name>.tsx` — только рендер и передача пропсов, вызывает этот хук.

## 5. Подключить роут (если это страница)

```tsx
// app/(main)/<route>/page.tsx
import { SomeWidget } from "@/widgets/SomeWidget";

export default function Page() {
  return <SomeWidget />;
}
```
3–6 строк, никакой бизнес-логики в файле роута.

## 6. Проверить перед коммитом

```bash
yarn lint          # реально валит билд при нарушении границ слоёв (no-restricted-imports)
npx tsc --noEmit
```

Явно перепроверить направление импортов: `app → widgets → features → entities → shared`, никаких импортов "вбок" или "вверх", никаких импортов мимо чужого `index.ts`.

## 7. Прочее

- Toasts — `notify.success/error` из `@/shared/ui/notify`, не `sonner` напрямую.
- `"use client"` — только если реально нужны состояние/эффекты/браузерные API.
- Новый переиспользуемый UI-примитив без бизнес-контекста → в `shared/ui`, не оставлять внутри widget'а, если он пригодится ещё где-то.
