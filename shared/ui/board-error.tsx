"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { toUserErrorMessage } from "@/shared/api/http";

/**
 * Сообщение об ошибке на админ-экране с кнопкой «Повторить»: данные
 * перезапрашиваются без перезагрузки страницы, поэтому судья посреди турнира не
 * теряет экран и введённое состояние.
 *
 * Текст берётся из слоя API (там служебные строки бэкенда заменены на понятные),
 * а `fallback` описывает, что именно не удалось загрузить, — он используется,
 * когда сервер не сказал ничего конкретного.
 */
export function BoardError({
  error,
  fallback,
  onRetry,
  className,
}: {
  error: unknown;
  fallback: string;
  /** Перезапрос данных экрана. Без него кнопка не показывается. */
  onRetry?: () => Promise<unknown> | unknown;
  className?: string;
}) {
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (!onRetry || retrying) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      role="alert"
      className={cn(
        "rounded border border-red-400 bg-red-100 px-4 py-3 text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-200",
        className,
      )}
    >
      <p>{toUserErrorMessage(error, fallback)}</p>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3"
          disabled={retrying}
          onClick={() => void handleRetry()}
        >
          <RefreshCw className={cn("h-4 w-4", retrying && "animate-spin")} />
          {retrying ? "Повторяем…" : "Повторить"}
        </Button>
      ) : null}
    </div>
  );
}
