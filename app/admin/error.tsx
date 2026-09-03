"use client";

import { useEffect } from "react";
import { Button } from "@/shared/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8">
      <h2 className="text-xl font-semibold">Ошибка административной панели</h2>
      <p className="text-sm text-muted-foreground">
        Попробуйте ещё раз. Если ошибка повторится, вернитесь позже.
      </p>
      <Button type="button" onClick={reset}>
        Повторить
      </Button>
    </div>
  );
}
