# National Championship frontend

Next.js-приложение чемпионата. Dev-сервер: `npm run dev` → [http://localhost:4001](http://localhost:4001). API — соседний репозиторий `nc_nest_backend` (по умолчанию `http://localhost:3000`, см. `NEXT_PUBLIC_API_BASE_URL`).

## Подтверждение почты

Бэкенд подтверждает email сам (Nest + SMTP), не Auth0/Clerk. Подробности и переменные окружения — в README бэкенда.

После `POST /auth/sign-up` токена нет: показывается экран «проверьте почту». Письмо ведёт на:

```
/verify-email?token=...
```

Страница вызывает `POST /auth/verify-email` и сохраняет `accessToken`. Повторная отправка — `POST /auth/resend-verification`.

Пока `emailVerified === false`, запись на событие на бэкенде запрещена (403). В кабинете и на странице события показывается баннер с повторной отправкой письма. Войти по паролю до подтверждения можно.

Локально, если SMTP не задан, ссылка пишется в консоль Nest, а не на почту.
