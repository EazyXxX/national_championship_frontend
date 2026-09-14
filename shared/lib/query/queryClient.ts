import { QueryClient, isServer } from "@tanstack/react-query";
import { isUnauthorizedError } from "./queryError";

function shouldRetry(failureCount: number, error: unknown) {
  if (isUnauthorizedError(error)) return false;
  return failureCount < 3;
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        // Возврат на вкладку = сразу свежие данные. Это главный «дешёвый»
        // механизм актуальности: судья вернулся к вкладке — увидел изменения,
        // админ вернулся к вкладке — увидел новый счёт/статус.
        refetchOnWindowFocus: true,
        retry: shouldRetry,
      },
      mutations: {
        retry: shouldRetry,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  if (isServer) {
    return makeQueryClient();
  }
  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient();
  }
  return browserQueryClient;
}
