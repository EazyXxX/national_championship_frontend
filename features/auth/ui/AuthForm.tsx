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
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import UnderlinedLink from "@/shared/ui/underlinedLink";
import { notify } from "@/shared/ui/notify";
import { useState } from "react";
import { useAuthStore } from "@/shared/lib/auth";
import { signIn, signUp, resendVerification } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { cn } from "@/shared/lib/utils";
import { validateEmail, validatePassword, validateRequiredNamePart } from "@/shared/lib/validation";
import {
  formatResendWait,
  useResendCooldown,
} from "../model/useResendCooldown";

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

const NAME_LABELS: Record<"lastName" | "firstName" | "middleName", string> = {
  lastName: "Фамилия",
  firstName: "Имя",
  middleName: "Отчество",
};

const NAME_PLACEHOLDERS: Record<
  "lastName" | "firstName" | "middleName",
  string
> = {
  lastName: "Введите фамилию",
  firstName: "Введите имя",
  middleName: "Введите отчество",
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

function scrollFieldIntoView(target: HTMLElement) {
  window.setTimeout(() => {
    target.scrollIntoView({ block: "center", behavior: "smooth" });
  }, 350);
}

function AuthFieldsCard({
  tabKey,
  form,
  errors,
  onChange,
}: {
  tabKey: AuthTabs;
  form: FormData;
  errors: Record<Field, string>;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const { fields, description } = authTabsConfig[tabKey];
  const isSignUp = tabKey === AuthTabs.signUp;

  return (
    <Card variant="transparent" className="w-full gap-4 py-4">
      <CardHeader className="shrink-0 px-0">
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 px-0">
        {fields.map((field) => {
          const fieldId = `${tabKey}-${field}`;
          const isNameField =
            field === "lastName" ||
            field === "firstName" ||
            field === "middleName";

          return (
            <div key={field} className="mb-4 space-y-1">
              <Label htmlFor={fieldId} className="mb-2">
                {isNameField
                  ? `${NAME_LABELS[field]} *`
                  : field === "email"
                    ? `Эл. почта${isSignUp ? " *" : ""}`
                    : `Пароль${isSignUp ? " *" : ""}`}
              </Label>
              <Input
                id={fieldId}
                name={field}
                type={field === "password" ? "password" : "text"}
                inputMode={field === "email" ? "email" : undefined}
                autoComplete={
                  field === "email"
                    ? "username"
                    : field === "password"
                      ? isSignUp
                        ? "new-password"
                        : "current-password"
                      : field === "lastName"
                        ? "family-name"
                        : field === "firstName"
                          ? "given-name"
                          : field === "middleName"
                            ? "additional-name"
                            : undefined
                }
                autoCapitalize={
                  field === "email" || field === "password" ? "none" : "words"
                }
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint={
                  fields.indexOf(field) === fields.length - 1 ? "done" : "next"
                }
                value={form[field]}
                onChange={onChange}
                onFocus={(event) => {
                  scrollFieldIntoView(event.currentTarget);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  const index = fields.indexOf(field);
                  if (index < 0 || index >= fields.length - 1) return;
                  event.preventDefault();
                  document
                    .getElementById(`${tabKey}-${fields[index + 1]}`)
                    ?.focus();
                }}
                required={isSignUp}
                className={errors[field] ? "border-red-500" : ""}
              />
              <div>
                {errors[field] ? (
                  <p className="text-sm text-red-500">{errors[field]}</p>
                ) : null}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function SignupHeightSizer() {
  const { fields, description } = authTabsConfig[AuthTabs.signUp];

  return (
    <Card variant="transparent" className="w-full gap-4 py-4">
      <CardHeader className="shrink-0 px-0">
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 px-0">
        {fields.map((field) => {
          const isNameField =
            field === "lastName" ||
            field === "firstName" ||
            field === "middleName";

          return (
            <div key={field} className="mb-4 space-y-1">
              <Label className="mb-2">
                {isNameField
                  ? `${NAME_LABELS[field]} *`
                  : field === "email"
                    ? "Эл. почта *"
                    : "Пароль *"}
              </Label>
              <div className="h-9 w-full rounded-md border border-input" />
              <div />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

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
  const {
    secondsLeft: resendSecondsLeft,
    cooling: resendCooling,
    start: startResendCooldown,
  } = useResendCooldown(pendingEmail);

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
        startResendCooldown(email);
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
    if (!pendingEmail || resending || resendCooling) return;
    setResending(true);
    try {
      await resendVerification(pendingEmail);
      startResendCooldown(pendingEmail);
      notify.success("Письмо отправлено. Проверьте почту.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        startResendCooldown(pendingEmail);
      }
      notify.error(
        err instanceof ApiError ? err.message : "Не удалось отправить письмо",
      );
    } finally {
      setResending(false);
    }
  };

  const frameClass = cn(
    "flex w-full min-w-0 flex-col",
    fillHeight && "min-h-0 flex-1",
  );

  const fieldsSlotClass = cn(
    "relative min-w-0",
    fillHeight && "min-h-0 flex-1 overflow-hidden",
  );

  const fieldsPaneClass = cn(
    "min-w-0",
    fillHeight &&
      "absolute inset-0 overflow-y-auto overscroll-contain pr-3 [scrollbar-width:thin]",
  );

  const signupSizer = (
    <div className="invisible pointer-events-none select-none" aria-hidden>
      <SignupHeightSizer />
    </div>
  );

  const footerClass = cn(
    "flex shrink-0 flex-col items-stretch gap-3 px-0",
    fillHeight ? "mt-auto border-t border-border pt-3" : "mt-4",
  );

  return (
    <Tabs
      value={tab}
      onValueChange={(val) => {
        setTab(val as AuthTabs);
        setPendingEmail("");
        setErrors(initialErrors);
      }}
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

      {pendingEmail ? (
        <div key="check-email" className={frameClass}>
          <div className={fieldsSlotClass}>
            {signupSizer}
            <div className={cn(fieldsPaneClass, "flex flex-col justify-center py-4")}>
              <p>
                Мы отправили ссылку на{" "}
                <span className="font-medium break-all">{pendingEmail}</span>.
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                Перейдите по ссылке в письме, чтобы подтвердить почту. После
                этого можно войти и записываться на события.
              </p>
            </div>
          </div>
          <CardFooter className={footerClass}>
            <Button
              type="button"
              disabled={resending || resendCooling}
              onClick={() => void handleResend()}
              className="h-11 w-full !border-0 shadow-none outline-none ring-0 sm:h-9"
            >
              {resending
                ? "Отправляем…"
                : resendCooling
                  ? formatResendWait(resendSecondsLeft)
                  : "Отправить письмо ещё раз"}
            </Button>
          </CardFooter>
        </div>
      ) : (
        <form
          key="auth-form"
          onSubmit={handleSubmit}
          noValidate
          className={frameClass}
        >
          <div className={fieldsSlotClass}>
            {signupSizer}
            <div className={fieldsPaneClass}>
              <AuthFieldsCard
                tabKey={tab}
                form={form}
                errors={errors}
                onChange={handleChange}
              />
            </div>
          </div>
          <CardFooter className={footerClass}>
            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full !border-0 shadow-none outline-none ring-0 sm:h-9"
            >
              {isSignUp
                ? loading
                  ? "Регистрируем..."
                  : "Зарегистрироваться"
                : loading
                  ? "Входим..."
                  : "Войти"}
            </Button>
            <UnderlinedLink
              className={cn(
                "self-center dark:text-white",
                isSignUp && "hidden",
              )}
              href="#"
              tabIndex={isSignUp ? -1 : undefined}
              onClick={(event) => {
                event.preventDefault();
                if (isSignUp) return;
                onForgotPassword?.(form.email);
              }}
            >
              Забыли пароль?
            </UnderlinedLink>
          </CardFooter>
        </form>
      )}
    </Tabs>
  );
}

export default AuthForm;
