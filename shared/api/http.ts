import { withApiBase } from "@/shared/config/api";
import { getToken, useAuthStore } from "@/shared/lib/auth";
import { sessionEndedReason } from "@/shared/lib/auth/session-ended";

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

const GENERIC_SERVER_ERROR =
  "Что-то пошло не так. Попробуйте ещё раз чуть позже.";

/**
 * Сервер отклонил сам запрос: неверные параметры — чаще всего это устаревшая
 * или подправленная вручную ссылка. Писать «попробуйте позже» тут нельзя:
 * ожидание ничего не изменит, помочь может только обновление ссылки.
 */
const INVALID_REQUEST_ERROR =
  "Не удалось выполнить запрос. Обновите страницу и попробуйте снова.";

/**
 * `class-validator` вернул список ошибок полей: значит, не сошлись данные,
 * которые ввёл человек, — советовать «обновите страницу» тут бессмысленно.
 */
const INVALID_FIELDS_ERROR =
  "Сервер не принял данные. Проверьте заполненные поля.";

const UNAUTHORIZED_ERROR = "Нужно войти в систему заново.";
const FORBIDDEN_ERROR = "Недостаточно прав для этого действия.";
const NOT_FOUND_ERROR = "Запрашиваемые данные не найдены.";
const TOO_MANY_REQUESTS_ERROR =
  "Слишком много запросов. Подождите немного и попробуйте снова.";
const SERVER_UNAVAILABLE_ERROR =
  "Сервер недоступен. Попробуйте ещё раз чуть позже.";

/**
 * Понятный текст для случаев, когда осмысленного сообщения от бэкенда нет:
 * пришёл только код, либо служебная английская строка. Русские
 * бизнес-сообщения бэкенда («Бой уже завершён», «Ничья: выберите победителя»)
 * сохраняются как есть — они точнее любого общего текста.
 */
const STATUS_MESSAGES: Record<number, string> = {
  400: INVALID_REQUEST_ERROR,
  401: UNAUTHORIZED_ERROR,
  403: FORBIDDEN_ERROR,
  404: NOT_FOUND_ERROR,
  408: "Сервер не ответил вовремя. Попробуйте ещё раз.",
  409: "Данные уже изменились. Обновите страницу и повторите действие.",
  413: "Файл слишком большой для загрузки.",
  422: INVALID_FIELDS_ERROR,
  429: TOO_MANY_REQUESTS_ERROR,
  502: SERVER_UNAVAILABLE_ERROR,
  503: SERVER_UNAVAILABLE_ERROR,
  504: SERVER_UNAVAILABLE_ERROR,
};

/** Наши собственные подстановки: они не «сообщения сервера». */
const PLACEHOLDER_MESSAGES = new Set<string>([
  GENERIC_SERVER_ERROR,
  ...Object.values(STATUS_MESSAGES),
]);

/**
 * Английские строки, на которые опирается логика приложения (по ним выбирается
 * свой текст ошибки), поэтому их нельзя подменять: например, «Invalid
 * credentials» разбирает форма входа.
 */
const MEANINGFUL_MESSAGES = new Set(["invalid credentials"]);

function statusMessage(status: number): string {
  return STATUS_MESSAGES[status] ?? GENERIC_SERVER_ERROR;
}

/**
 * Служебный ли текст ошибки.
 *
 * Бэкенд отвечает по-русски, а английские строки приходят только из технических
 * слоёв: валидатор Nest («Validation failed (uuid is expected)»), роутер
 * («Cannot GET /api/...»), охранники («Forbidden resource»), заголовок
 * авторизации («Authorization header missing»), троттлинг
 * («ThrottlerException: Too Many Requests»). Поэтому признак простой:
 * сообщение без кириллицы, но с латиницей — не для пользователя.
 */
function isTechnicalMessage(message: string): boolean {
  const normalized = message.trim().toLowerCase();
  if (!normalized) return true;
  if (MEANINGFUL_MESSAGES.has(normalized)) return false;
  if (PLACEHOLDER_MESSAGES.has(message)) return true;
  if (/^http\s+\d{3}$/i.test(normalized)) return true;
  return /[a-z]/i.test(normalized) && !/[а-яё]/i.test(normalized);
}

/** Список ошибок полей от `class-validator` (массив в `message`). */
function hasFieldErrors(body: unknown): boolean {
  return Boolean(
    body &&
    typeof body === "object" &&
    Array.isArray((body as { message?: unknown }).message),
  );
}

/**
 * Понятный пользователю текст ошибки HTTP: значимое сообщение бэкенда
 * сохраняем, служебное — заменяем текстом по смыслу ошибки.
 */
function humanMessage(
  status: number,
  rawMessage: string,
  fieldErrors: boolean,
): string {
  if (!isTechnicalMessage(rawMessage)) return rawMessage;
  if (fieldErrors && status < 500) return INVALID_FIELDS_ERROR;
  return statusMessage(status);
}

function extractMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const message = (body as { message?: unknown }).message;
  if (typeof message === "string") return message;
  if (Array.isArray(message)) return message.map(String).join(", ");
  return fallback;
}

/**
 * Сервер не сказал ничего конкретного: тут текст экрана точнее. Во всех
 * остальных случаях понятнее сообщение самого сервера — оно уже приведено к
 * русскому в `apiFetch` и объясняет причину (вход, права, лимит, код ответа).
 */
function isContextPreferred(message: string): boolean {
  return (
    message === GENERIC_SERVER_ERROR ||
    message === INVALID_REQUEST_ERROR ||
    message === INVALID_FIELDS_ERROR
  );
}

/**
 * Понятный текст ошибки для конкретного экрана: `fallback` описывает, что именно
 * не удалось сделать («Не удалось загрузить ковры»), поэтому он используется
 * только там, где сервер не сказал ничего конкретного.
 */
export function toUserErrorMessage(
  error: unknown,
  fallback = GENERIC_SERVER_ERROR,
): string {
  if (error instanceof ApiError) {
    if (isContextPreferred(error.message)) return fallback;
    return error.message || fallback;
  }
  if (error instanceof Error && error.message.trim()) {
    if (isTechnicalMessage(error.message)) return fallback;
    return error.message;
  }
  return fallback;
}

type ApiFetchOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  auth?: boolean;
};

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { body, auth = true, headers, ...rest } = options;
  const finalHeaders = new Headers(headers);

  if (body !== undefined && !(body instanceof FormData)) {
    if (!finalHeaders.has("Content-Type")) {
      finalHeaders.set("Content-Type", "application/json");
    }
  }

  if (auth) {
    const token = getToken();
    if (token) finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(withApiBase(path), {
      ...rest,
      headers: finalHeaders,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Нет соединения с сервером. Проверьте интернет и попробуйте снова.",
      0,
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    const rawMessage = extractMessage(
      parsed,
      res.statusText || `HTTP ${res.status}`,
    );
    const message = humanMessage(
      res.status,
      rawMessage,
      hasFieldErrors(parsed),
    );
    const error = new ApiError(message, res.status, parsed);
    if (error.status === 401 && auth && getToken()) {
      // Токен был, но сервер его отклонил: сессия оборвана, а не истекла
      // сама по себе — UI покажет banner вместо молчаливого разлогина.
      // Разбор по rawMessage: `error.message` уже переведён на русский.
      useAuthStore.getState().endSession(sessionEndedReason(rawMessage));
    }
    throw error;
  }

  return parsed as T;
}
