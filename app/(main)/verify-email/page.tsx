"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { verifyEmail } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { useAuthStore } from "@/shared/lib/auth";
import { Button } from "@/shared/ui/button";
import { Loader } from "@/shared/ui/loader";
import { PageLoading } from "@/shared/ui/page-loading";

type Status = "pending" | "success" | "error";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const setToken = useAuthStore((s) => s.setToken);
  const [status, setStatus] = useState<Status>(token ? "pending" : "error");
  const [error, setError] = useState(
    token ? "" : "В ссылке нет токена подтверждения.",
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    void verifyEmail(token)
      .then((accessToken) => {
        if (cancelled) return;
        setToken(accessToken);
        setStatus("success");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Не удалось подтвердить почту. Запросите новое письмо.",
        );
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [token, setToken]);

  return (
    <main className="flex justify-center">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg dark:bg-zinc-900">
        {status === "pending" ? (
          <Loader size="lg" label="Подтверждаем почту…" />
        ) : status === "success" ? (
          <div className="space-y-4 text-center">
            <h1 className="text-2xl font-bold">Почта подтверждена</h1>
            <p className="text-muted-foreground">
              Теперь можно записываться на события.
            </p>
            <Button asChild className="h-11 w-full sm:h-9">
              <Link href="/account">Перейти в личный кабинет</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Не удалось подтвердить почту</h1>
            <p className="text-sm text-muted-foreground">{error}</p>
            <p className="text-sm text-muted-foreground">
              Войдите в аккаунт и отправьте письмо ещё раз из личного кабинета.
            </p>
            <Button asChild variant="outline" className="h-11 w-full sm:h-9">
              <Link href="/account">Войти</Link>
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}

export default function VerifyEmailPage() {
  return (
    // Своя граница нужна из-за useSearchParams; вид загрузки — общий для
    // приложения (app/(main)/loading.tsx рисует тот же PageLoading).
    <Suspense fallback={<PageLoading />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
