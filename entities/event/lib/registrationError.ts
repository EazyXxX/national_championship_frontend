import { ApiError } from "@/shared/api/http";

const ALREADY_REGISTERED_RE =
  /already registered|уже (запис|зарегистрирован)/i;
const COMPLETED_EVENT_RE = /completed event|заверш[её]нн/i;

export function isAlreadyRegisteredError(error: unknown): boolean {
  return (
    error instanceof ApiError && ALREADY_REGISTERED_RE.test(error.message)
  );
}

export function eventRegistrationErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "Не удалось записаться на событие.";
  }
  if (COMPLETED_EVENT_RE.test(error.message)) {
    return "Нельзя записаться на завершённое событие";
  }
  if (/[а-яё]/i.test(error.message)) {
    return error.message;
  }
  return "Не удалось записаться на событие.";
}
