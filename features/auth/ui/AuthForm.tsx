"use client";

import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import UnderlinedLink from "@/shared/ui/underlinedLink";
import { notify } from "@/shared/ui/notify";
import { useState } from "react";
import { useAuthStore } from "@/shared/lib/auth";
import { signIn, signUp, resendVerification } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { cn } from "@/shared/lib/utils";
import { validateEmail, validatePassword, validateRequiredNamePart } from "@/shared/lib/validation";

enum AuthTabs {
  signIn = "sign-in",
  signUp = "sign-up",
}

type Field = "lastName" | "firstName" | "middleName" | "email" | "password";
type FormData = Record<Field, string>;
type TabConfig = { description: string; fields: Field[] };

const authTabsConfig: Record<AuthTabs, TabConfig> = {
  [AuthTabs.signIn]: {
    description: "Войдите в систему",
    fields: ["email", "password"],
  },
  [AuthTabs.signUp]: {
    description: "Зарегистрируйтесь как новый пользователь",
    fields: ["lastName", "firstName", "middleName", "email", "password"],
  },
};

const initialForm: FormData = {
  lastName: "",
  firstName: "",
  middleName: "",
  email: "",
  password: "",
};
const initialErrors: Record<Field, string> = {
  lastName: "",
  firstName: "",
  middleName: "",
  email: "",
  password: "",
};

export function AuthForm({
  onForgotPassword,
  onSignIn,
  fillHeight = false,
}: {
  onForgotPassword?: (email: string) => void;
  onSignIn?: () => void;
  fillHeight?: boolean;
}) {
  const [form, setForm] = useState<FormData>(initialForm);
  const [errors, setErrors] = useState(initialErrors);
  const [loading, setLoading] = useState(false);
  const { setToken } = useAuthStore();
  const [tab, setTab] = useState<AuthTabs>(AuthTabs.signIn);
  const [pendingEmail, setPendingEmail] = useState("");
  const [resending, setResending] = useState(false);

  const isSignUp = tab === AuthTabs.signUp;
  const { fields } = authTabsConfig[tab];

  const validators: Record<Field, (value: string) => string> = {
    lastName: (v) => validateRequiredNamePart(v, "Фамилия"),
    firstName: (v) => {
      const trimmed = v.trim();
      if (!trimmed) return "Обязательное поле";
      if (trimmed.length < 2) return "Имя должно быть не менее 2 символов";
      return "";
    },
    middleName: (v) => {
      const trimmed = v.trim();
      if (!trimmed) return "Обязательное поле";
      if (trimmed.length < 2) return "Отчество должно быть не менее 2 символов";
      return "";
    },
    email: validateEmail,
    password: validatePassword,
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target as { name: Field; value: string };
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors = { ...initialErrors };

    fields.forEach((field) => {
      newErrors[field] = validators[field](form[field]);
    });

    setErrors(newErrors);
    if (Object.values(newErrors).some((error) => error)) return;

    setLoading(true);
    try {
      if (isSignUp) {
        const { email } = await signUp({
          email: form.email,
          password: form.password,
          lastName: form.lastName,
          firstName: form.firstName,
          middleName: form.middleName,
        });
        setPendingEmail(email);
        notify.success("Проверьте почту, чтобы подтвердить аккаунт");
        setForm(initialForm);
        setErrors(initialErrors);
        return;
      }

      const token = await signIn(form.email, form.password);
      setToken(token);
      onSignIn?.();
      setForm(initialForm);
      setErrors(initialErrors);
    } catch (err) {
      const description =
        err instanceof ApiError ? err.message : "Проверьте введённые данные и попробуйте снова";
      notify.error(description);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!pendingEmail) return;
    setResending(true);
    try {
      await resendVerification(pendingEmail);
      notify.success("Письмо отправлено. Проверьте почту.");
    } catch (err) {
      notify.error(
        err instanceof ApiError ? err.message : "Не удалось отправить письмо",
      );
    } finally {
      setResending(false);
    }
  };

  if (pendingEmail) {
    return (
      <div
        className={cn(
          "flex w-full flex-col gap-4 py-2",
          fillHeight && "h-full min-h-0 justify-center",
        )}
      >
        <p>
          Мы отправили ссылку на{" "}
          <span className="font-medium break-all">{pendingEmail}</span>.
        </p>
        <p className="text-sm text-muted-foreground">
          Перейдите по ссылке в письме, чтобы подтвердить почту. После этого
          можно войти и записываться на события.
        </p>
        <Button
          type="button"
          disabled={resending}
          onClick={() => void handleResend()}
          className="h-11 w-full !border-0 shadow-none outline-none ring-0 sm:h-9"
        >
          {resending ? "Отправляем…" : "Отправить письмо ещё раз"}
        </Button>
        <UnderlinedLink
          className="self-center dark:text-white"
          href="#"
          onClick={(event) => {
            event.preventDefault();
            setPendingEmail("");
            setTab(AuthTabs.signIn);
          }}
        >
          Вернуться ко входу
        </UnderlinedLink>
      </div>
    );
  }

  return (
    <Tabs
      defaultValue={AuthTabs.signIn}
      value={tab}
      onValueChange={(val) => setTab(val as AuthTabs)}
      className={cn("w-full min-w-0", fillHeight && "flex h-full min-h-0 flex-col")}
    >
      <TabsList className="grid h-11 w-full shrink-0 grid-cols-2 bg-muted p-1 sm:h-10">
        <TabsTrigger
          value={AuthTabs.signIn}
          className="border-0 shadow-none data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-background"
        >
          Вход
        </TabsTrigger>
        <TabsTrigger
          value={AuthTabs.signUp}
          className="border-0 shadow-none data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-background"
        >
          Регистрация
        </TabsTrigger>
      </TabsList>

      <div
        className={cn(
          "grid w-full min-w-0",
          fillHeight && "min-h-0 flex-1",
        )}
      >
        {Object.entries(authTabsConfig).map(([key, config]) => {
          const panelIsSignUp = key === AuthTabs.signUp;
          return (
          <TabsContent
            key={key}
            value={key}
            forceMount
            inert={key !== tab || undefined}
            className={cn(
              "col-start-1 row-start-1 w-full",
              "flex min-h-0 flex-col",
              "data-[state=inactive]:invisible data-[state=inactive]:pointer-events-none",
              "[&[hidden]]:flex",
              fillHeight && "h-full",
            )}
          >
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex h-full min-h-0 w-full flex-col"
            >
              <Card
                variant="transparent"
                className={cn(
                  "h-full min-h-0 w-full gap-4 py-4",
                  fillHeight && "overflow-hidden py-3",
                )}
              >
                <CardHeader className="shrink-0 px-0">
                  <CardDescription>{config.description}</CardDescription>
                </CardHeader>
                <CardContent
                  className={cn(
                    "min-h-0 flex-1 space-y-2 px-0",
                    fillHeight && "overflow-y-auto overscroll-contain pr-4",
                  )}
                >
                  {config.fields.map((field) => {
                    const fieldId = `${key}-${field}`;
                    if (panelIsSignUp && (field === "lastName" || field === "firstName" || field === "middleName")) {
                      const labels: Record<string, string> = {
                        lastName: "Фамилия",
                        firstName: "Имя",
                        middleName: "Отчество",
                      };
                      const placeholders: Record<string, string> = {
                        lastName: "Введите фамилию",
                        firstName: "Введите имя",
                        middleName: "Введите отчество",
                      };

                      return (
                        <div key={field} className="space-y-1 mb-4">
                          <Label htmlFor={fieldId} className="mb-2">
                            {labels[field]} *
                          </Label>
                          <Input
                            id={fieldId}
                            name={field}
                            type="text"
                            placeholder={placeholders[field]}
                            value={form[field]}
                            onChange={handleChange}
                            required
                            tabIndex={key === tab ? undefined : -1}
                            className={`${errors[field] ? "border-red-500" : ""}`}
                          />
                          <div>
                            {errors[field] && (
                              <p className="text-red-500 text-sm">
                                {errors[field]}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={field} className="space-y-1 mb-4">
                        <Label htmlFor={fieldId} className="mb-2">
                          {field === "email" ? "Эл. почта" : "Пароль"}
                          {panelIsSignUp ? " *" : ""}
                        </Label>
                        <Input
                          id={fieldId}
                          name={field}
                          type={field === "password" ? "password" : "text"}
                          placeholder={
                            field === "email"
                              ? "E-mail пользователя"
                              : "Не менее 6 символов"
                          }
                          value={form[field]}
                          onChange={handleChange}
                          required={panelIsSignUp}
                          tabIndex={key === tab ? undefined : -1}
                          className={`${errors[field] ? "border-red-500" : ""}`}
                        />
                        <div>
                          {errors[field] && (
                            <p className="text-red-500 text-sm">
                              {errors[field]}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </CardContent>

                <CardFooter
                  className={cn(
                    "mt-auto flex shrink-0 flex-col items-stretch gap-3 px-0",
                    fillHeight ? "border-t border-border pt-3" : "mt-4",
                  )}
                >
                  <Button
                    type="submit"
                    disabled={loading}
                    tabIndex={key === tab ? undefined : -1}
                    className="h-11 w-full !border-0 shadow-none outline-none ring-0 sm:h-9"
                  >
                    {panelIsSignUp
                      ? loading
                        ? "Регистрируем..."
                        : "Зарегистрироваться"
                      : loading
                        ? "Входим..."
                        : "Войти"}
                  </Button>
                  {!panelIsSignUp && (
                    <UnderlinedLink
                      className="self-center dark:text-white"
                      href="#"
                      tabIndex={key === tab ? undefined : -1}
                      onClick={(event) => {
                        event.preventDefault();
                        onForgotPassword?.(form.email);
                      }}
                    >
                      Забыли пароль?
                    </UnderlinedLink>
                  )}
                </CardFooter>
              </Card>
            </form>
          </TabsContent>
          );
        })}
      </div>
    </Tabs>
  );
}

export default AuthForm;
