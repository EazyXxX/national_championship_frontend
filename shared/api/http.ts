import { withApiBase } from "@/shared/config/api";
import { getToken, useAuthStore } from "@/shared/lib/auth";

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

const TECHNICAL_MESSAGES = new Set([
  "internal server error",
  "bad gateway",
  "service unavailable",
  "gateway timeout",
  "http error",
]);

function extractMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const message = (body as { message?: unknown }).message;
  if (typeof message === "string") return message;
  if (Array.isArray(message)) return message.map(String).join(", ");
  return fallback;
}

function isTechnicalMessage(message: string): boolean {
  const normalized = message.trim().toLowerCase();
  if (!normalized) return true;
  if (TECHNICAL_MESSAGES.has(normalized)) return true;
  if (/^http\s+\d{3}$/i.test(normalized)) return true;
  return false;
}

/** User-facing text: keep meaningful 4xx from API, hide raw 5xx / Nest English. */
export function toUserErrorMessage(
  error: unknown,
  fallback = GENERIC_SERVER_ERROR,
): string {
  if (error instanceof ApiError) {
    if (error.status >= 500) return GENERIC_SERVER_ERROR;
    if (isTechnicalMessage(error.message)) return fallback;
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
    const message =
      res.status >= 500 || isTechnicalMessage(rawMessage)
        ? GENERIC_SERVER_ERROR
        : rawMessage;
    const error = new ApiError(message, res.status, parsed);
    if (error.status === 401 && auth && getToken()) {
      useAuthStore.getState().logout();
    }
    throw error;
  }

  return parsed as T;
}
