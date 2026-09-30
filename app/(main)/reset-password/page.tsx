"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resetPassword } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { FieldError } from "@/shared/ui/field-error";
import { PageLoading } from "@/shared/ui/page-loading";
import { PasswordStrengthMeter } from "@/shared/ui/password-strength-meter";
import {
  passwordPolicyFieldError,
  validatePassword,
} from "@/shared/lib/validation";

type Status = "form" | "success" | "error";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [status, setStatus] = useState<Status>(token ? "form" : "error");
  const [submitError, setSubmitError] = useState(
    token ? "" : "В ссылке нет токена восстановления пароля.",
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({ password: "", confirmPassword: "" });
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;

    const passwordError = validatePassword(password);
    const confirmError =
      confirmPassword !== password ? "Пароли не совпадают" : "";
    setErrors({ password: passwordError, confirmPassword: confirmError });
    if (passwordError || confirmError) return;

    setPending(true);
    try {
      await resetPassword(token, password);
      setStatus("success");
    } catch (err) {
      // Отказ политики пароля (словарь, HIBP) — в ошибку поля; прочие 400
      // про саму ссылку («недействительна или устарела») — на экран: иначе
      // человек с мёртвой ссылкой будет править пароль бесконечно.
      const fieldError =
        err instanceof ApiError && err.status === 400
          ? passwordPolicyFieldError(err.message)
          : null;
      if (fieldError) {
        setErrors((prev) => ({ ...prev, password: fieldError }));
      } else {
        setSubmitError(
          err instanceof ApiError
            ? err.message
            : "Не удалось изменить пароль. Попробуйте позже.",
        );
        setStatus("error");
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="flex justify-center">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg dark:bg-zinc-900">
        {status === "form" ? (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <h1 className="text-2xl font-bold">Новый пароль</h1>
            <p className="text-sm text-muted-foreground">
              Придумайте новый пароль для входа в аккаунт.
            </p>
            <div className="space-y-2">
              <Label htmlFor="reset-password">Новый пароль</Label>
              <Input
                id="reset-password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, password: "" }));
                }}
                disabled={pending}
                aria-invalid={Boolean(errors.password)}
                className={errors.password ? "border-red-500" : ""}
              />
              <FieldError>{errors.password}</FieldError>
              <PasswordStrengthMeter password={password} className="pt-1" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reset-password-confirm">
                Повторите новый пароль
              </Label>
              <Input
                id="reset-password-confirm"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, confirmPassword: "" }));
                }}
                disabled={pending}
                aria-invalid={Boolean(errors.confirmPassword)}
                className={errors.confirmPassword ? "border-red-500" : ""}
              />
              <FieldError>{errors.confirmPassword}</FieldError>
            </div>
            <Button
              type="submit"
              disabled={pending}
              className="h-11 w-full sm:h-9"
            >
              {pending ? "Сохраняем…" : "Сохранить пароль"}
            </Button>
          </form>
        ) : status === "success" ? (
          <div className="space-y-4 text-center">
            <h1 className="text-2xl font-bold">Пароль изменён</h1>
            <p className="text-muted-foreground">
              Войдите в аккаунт с новым паролем.
            </p>
            <Button asChild className="h-11 w-full sm:h-9">
              <Link href="/account">Войти</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold">Не удалось изменить пароль</h1>
            <p className="text-sm text-muted-foreground">{submitError}</p>
            <p className="text-sm text-muted-foreground">
              Запросите письмо для восстановления пароля ещё раз на странице
              входа.
            </p>
            <Button asChild variant="outline" className="h-11 w-full sm:h-9">
              <Link href="/account">К странице входа</Link>
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    // Общей загрузкой маршрута (app/(main)/loading.tsx) не обойтись: этой
    // странице нужна своя граница вокруг useSearchParams, поэтому fallback —
    // тот же единый вид загрузки, а не свой спиннер.
    <Suspense fallback={<PageLoading />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
