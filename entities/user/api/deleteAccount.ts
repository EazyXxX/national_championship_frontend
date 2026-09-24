import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";

/**
 * Удаление аккаунта текущего пользователя — «право на забвение»
 * (ст. 21 152-ФЗ). Тело `{ confirm: "delete" }` обязательно:
 * ValidationPipe бэкенда отклоняет запрос без явного подтверждения (400).
 * Клиент обязан разлогиниться сразу после успешного ответа.
 */
export async function deleteAccount(): Promise<void> {
  await apiFetch<void>(endpoints.users.me, {
    method: "DELETE",
    body: { confirm: "delete" },
  });
}
