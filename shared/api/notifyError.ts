import { ApiError, toUserErrorMessage } from "./http";
import { notify } from "@/shared/ui/notify";

/**
 * Тост об ошибке API, где причина — сообщение сервера, а не «ошибка»: бэкенд
 * по-русски объясняет, что именно запрещено или не получилось («Соревнование
 * завершено — результаты боёв менять нельзя.»), и этот текст точнее любого
 * общего fallback'а экрана.
 *
 * Заточено под блокировки: после завершения соревнования кнопки на досках
 * погашаются в течение ≤30 с (поллинг события), поэтому клики по «залипшим»
 * кнопкам — нормальный сценарий, и организатор должен видеть не «Данные уже
 * изменились. Обновите страницу…», а настоящую причину.
 *
 * Текст экрана («Не удалось назначить судей») идёт в description: он
 * удерживает контекст, когда причиной стала не блокировка, а другая ошибка.
 */
export function notifyApiError(error: unknown, fallback: string): void {
  const reason = toUserErrorMessage(error, fallback);
  const isServerReason = error instanceof ApiError && error.message === reason;

  notify.error(reason, isServerReason ? { description: fallback } : undefined);
}
