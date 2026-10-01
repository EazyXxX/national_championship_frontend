# National Championship frontend

Next.js-приложение чемпионата. Dev-сервер: `npm run dev` → [http://localhost:4001](http://localhost:4001). API — соседний репозиторий `nc_nest_backend` (по умолчанию `http://localhost:3000`, см. `NEXT_PUBLIC_API_BASE_URL`).

## Локальная БД для разработки

Postgres живёт в Docker-контейнере из бэкенд-репозитория. Команды `db:up / db:seed / db:backend / db:status / db:down` и документация — в README бэкенда (`../nc_nest_backend`); облачная Supabase при локальной работе не затрагивается.

Для фронтенда достаточно `NEXT_PUBLIC_API_BASE_URL=http://localhost:3000` в `.env.local` и запущенного бэкенда на локальной БД (`npm run db:backend` в репозитории бэкенда).

## Подтверждение почты

Бэкенд подтверждает email сам (Nest + SMTP), не Auth0/Clerk. Подробности и переменные окружения — в README бэкенда.

После `POST /auth/sign-up` токена нет: показывается экран «проверьте почту». Письмо ведёт на:

```
/verify-email?token=...
```

Страница вызывает `POST /auth/verify-email` и сохраняет `accessToken`. Повторная отправка — `POST /auth/resend-verification`.

Пока `emailVerified === false`, запись на событие на бэкенде запрещена (403). В кабинете и на странице события показывается баннер с повторной отправкой письма. Войти по паролю до подтверждения можно.

## Восстановление пароля

Окно «Забыли пароль?» вызывает `POST /auth/forgot-password`; бэкенд отвечает одинаково для любых адресов (anti-enumeration), письмо со ссылкой придёт только подтверждённому аккаунту. Ссылка ведёт на:

```
/reset-password?token=...
```

Страница вызывает `POST /auth/reset-password` (новый пароль + подтверждение). Токен одноразовый, живёт 1 час, после смены пароля обнуляется.

Локально, если SMTP не задан, ссылка пишется в консоль Nest, а не на почту.
