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
import { useEffect, useRef, useState } from "react";
import { useAuthStore } from "@/shared/lib/auth";
import { signIn, signUp, resendVerification } from "@/entities/user";
import { ApiError } from "@/shared/api/http";
import { cn } from "@/shared/lib/utils";
import {
  validateEmail,
  validatePasswordRequired,
  validatePassword,
  validateRequiredNamePart,
  passwordPolicyFieldError,
} from "@/shared/lib/validation";
import {
  formatResendWait,
  useResendCooldown,
} from "../model/useResendCooldown";
import { PERSONAL_DATA_POLICY_VERSION } from "@/shared/config/legal";
import { PersonalDataConsentCheckbox } from "@/shared/ui/personal-data-consent-checkbox";
import { PasswordStrengthMeter } from "@/shared/ui/password-strength-meter";
import { PasswordRequirements } from "@/shared/ui/password-requirements";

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
              {field === "password" && isSignUp && (
                <>
                  <PasswordStrengthMeter
                    password={form.password}
                    className="pt-1"
                  />
                  <PasswordRequirements
                    password={form.password}
                    className="pt-0.5"
                  />
                </>
              )}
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
  const [consent, setConsent] = useState(false);
  const [resending, setResending] = useState(false);
  const {
    secondsLeft: resendSecondsLeft,
    cooling: resendCooling,
    start: startResendCooldown,
  } = useResendCooldown(pendingEmail);

  const isSignUp = tab === AuthTabs.signUp;
  // Согласие по 152-ФЗ даётся на форме регистрации и сбрасывается после успеха.
  const consentMissing = isSignUp && !consent;
  const { fields } = authTabsConfig[tab];
  const scrollPaneRef = useRef<HTMLDivElement>(null);

  const resetSheetScroll = () => {
    const pane = scrollPaneRef.current;
    if (!pane) return;
    pane.querySelectorAll("[data-sheet-kb-spacer]").forEach((node) => {
      node.remove();
    });
    pane.scrollTop = 0;
    requestAnimationFrame(() => {
      pane.scrollTop = 0;
    });
  };

  useEffect(() => {
    resetSheetScroll();
  }, [tab]);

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
    // Для входа — только «не пусто»: старые аккаунты с короткими паролями
    // должны уметь входить, полную политику бэкенд применяет на sign-up/reset.
    password: isSignUp ? validatePassword : validatePasswordRequired,
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target as { name: Field; value: string };
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formEl = e.currentTarget as HTMLFormElement;

    const liveValues: FormData = {
      email:
        (formEl.elements.namedItem("email") as HTMLInputElement | null)
          ?.value ?? "",
      password:
        (formEl.elements.namedItem("password") as HTMLInputElement | null)
          ?.value ?? "",
      lastName:
        (formEl.elements.namedItem("lastName") as HTMLInputElement | null)
          ?.value ?? "",
      firstName:
        (formEl.elements.namedItem("firstName") as HTMLInputElement | null)
          ?.value ?? "",
      middleName:
        (formEl.elements.namedItem("middleName") as HTMLInputElement | null)
          ?.value ?? "",
    };

    const newErrors = { ...initialErrors };

    fields.forEach((field) => {
      newErrors[field] = validators[field](liveValues[field]);
    });

    setErrors(newErrors);
    if (Object.values(newErrors).some((error) => error)) {
      setForm(liveValues);
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { email } = await signUp({
          email: liveValues.email,
          password: liveValues.password,
          lastName: liveValues.lastName,
          firstName: liveValues.firstName,
          middleName: liveValues.middleName,
          acceptedPolicy: true,
          policyVersion: PERSONAL_DATA_POLICY_VERSION,
        });
        setPendingEmail(email);
        startResendCooldown(email);
        notify.success("Проверьте почту, чтобы подтвердить аккаунт");
        setForm(initialForm);
        setErrors(initialErrors);
        setConsent(false);
        return;
      }

      const token = await signIn(liveValues.email, liveValues.password);
      setToken(token);
      onSignIn?.();
      setForm(initialForm);
      setErrors(initialErrors);
    } catch (err) {
      setForm(liveValues);
      // Отказ политики пароля от бэкенда — в ошибку поля; префикс валидатора
      // DTO («password: ») снимает passwordPolicyFieldError.
      const passwordPolicyMessage =
        err instanceof ApiError && err.status === 400
          ? passwordPolicyFieldError(err.message)
          : null;
      if (isSignUp && passwordPolicyMessage) {
        setErrors((prev) => ({ ...prev, password: passwordPolicyMessage }));
      }
      const description =
        passwordPolicyMessage ??
        (err instanceof ApiError &&
        (err.status === 401 || err.message === "Invalid credentials")
          ? "Неверный email или пароль"
          : err instanceof ApiError
            ? err.message
            : "Проверьте введённые данные и попробуйте снова");
      notify.error(description);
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
    "min-w-0",
    fillHeight &&
      "grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden",
  );

  const fieldsPaneClass = cn(
    "min-w-0",
    fillHeight &&
      "relative z-[1] col-start-1 row-start-1 h-full min-h-0 overflow-y-auto overscroll-contain overflow-anchor-none touch-pan-y scroll-pt-3 scroll-pb-4 pr-3 [scrollbar-width:thin]",
  );

  const signupSizer = fillHeight ? (
    <div
      className="invisible pointer-events-none col-start-1 row-start-1 min-h-0 overflow-hidden select-none"
      aria-hidden
    >
      <SignupHeightSizer />
    </div>
  ) : null;

  const footerClass = cn(
    "flex shrink-0 flex-col items-stretch gap-2 px-0 [.border-t]:pt-3",
    fillHeight ? "mt-auto border-t border-border pt-3" : "mt-4",
  );

  return (
    <Tabs
      value={tab}
      onValueChange={(val) => {
        setTab(val as AuthTabs);
        // Вход и регистрация независимы: значения между ними не переносятся.
        setForm(initialForm);
        setPendingEmail("");
        setErrors(initialErrors);
        const focused = document.activeElement;
        if (
          focused instanceof HTMLElement &&
          focused.closest("[data-sheet-scroll]")
        ) {
          focused.blur();
        }
        resetSheetScroll();
      }}
      className={cn(
        "w-full min-w-0",
        fillHeight && "flex h-full min-h-0 flex-col",
      )}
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
            <div
              ref={scrollPaneRef}
              data-sheet-scroll
              className={cn(
                fieldsPaneClass,
                "flex flex-col justify-center py-4",
              )}
            >
              <p>
                Мы отправили ссылку на{" "}
                <span className="font-medium break-all">{pendingEmail}</span>.
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                Перейдите по ссылке из письма, чтобы подтвердить почту. После
                этого можно войти и записываться на события.
              </p>
            </div>
          </div>
          <CardFooter data-sheet-footer className={footerClass}>
            <Button
              type="button"
              disabled={resending || resendCooling}
              onClick={() => void handleResend()}
              className="h-11 w-full !border-0 shadow-none outline-none ring-0 sm:h-9"
            >
              {resendCooling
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
            <div
              ref={scrollPaneRef}
              data-sheet-scroll
              className={fieldsPaneClass}
            >
              <AuthFieldsCard
                tabKey={tab}
                form={form}
                errors={errors}
                onChange={handleChange}
              />
            </div>
          </div>
          <CardFooter data-sheet-footer className={footerClass}>
            {isSignUp && (
              <PersonalDataConsentCheckbox
                id="signup-personal-data-consent"
                checked={consent}
                onCheckedChange={setConsent}
                className="max-sm:min-h-11"
              />
            )}
            <UnderlinedLink
              className={cn(
                "h-auto min-h-0 self-center p-0 dark:text-white",
                isSignUp && "invisible pointer-events-none",
              )}
              href="#"
              tabIndex={isSignUp ? -1 : undefined}
              aria-hidden={isSignUp || undefined}
              onClick={(event) => {
                event.preventDefault();
                if (isSignUp) return;
                onForgotPassword?.(form.email);
              }}
            >
              Забыли пароль?
            </UnderlinedLink>
            <Button
              type="submit"
              disabled={loading || consentMissing}
              className="h-11 w-full !border-0 shadow-none outline-none ring-0 sm:h-9"
            >
              {isSignUp ? "Зарегистрироваться" : "Войти"}
            </Button>
          </CardFooter>
        </form>
      )}
    </Tabs>
  );
}

export default AuthForm;
