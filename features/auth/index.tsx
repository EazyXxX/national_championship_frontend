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
import { toast } from "sonner";
import { useState } from "react";
import { useAuthStore } from "@/features/auth/model/auth.store";
import { signIn, signUp } from "@/entities/user/api/auth";
import { ApiError } from "@/shared/api/http";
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

export function AuthForm({ onForgotPassword }: { onForgotPassword?: () => void }) {
  const [form, setForm] = useState<FormData>(initialForm);
  const [errors, setErrors] = useState(initialErrors);
  const [loading, setLoading] = useState(false);
  const { setToken } = useAuthStore();
  const [tab, setTab] = useState<AuthTabs>(AuthTabs.signIn);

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
      let token: string;
      if (isSignUp) {
        token = await signUp({
          email: form.email,
          password: form.password,
          lastName: form.lastName,
          firstName: form.firstName,
          middleName: form.middleName,
        });
      } else {
        token = await signIn(form.email, form.password);
      }
      setToken(token);

      toast.success(
        isSignUp ? "Вы успешно зарегистрировались ✅" : "Вы успешно вошли ✅",
        {
          description: isSignUp
            ? "Проверьте свою эл. почту для подтверждения"
            : "Добро пожаловать!",
          position: "top-center",
        },
      );

      setForm(initialForm);
      setErrors(initialErrors);
    } catch (err) {
      const description =
        err instanceof ApiError ? err.message : "Проверьте введённые данные и попробуйте снова";
      toast.error(isSignUp ? "Ошибка регистрации" : "Ошибка входа", {
        description,
      });
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Tabs
      defaultValue={AuthTabs.signIn}
      value={tab}
      onValueChange={(val) => setTab(val as AuthTabs)}
      className="w-full block h-[calc(100%-60px)]"
    >
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value={AuthTabs.signIn}>Вход</TabsTrigger>
        <TabsTrigger value={AuthTabs.signUp}>Регистрация</TabsTrigger>
      </TabsList>

      <div className="h-full">
        {Object.entries(authTabsConfig).map(([key, config]) => (
          <TabsContent key={key} value={key} className="h-full">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="h-full flex flex-col justify-between"
            >
              <Card
                variant="transparent"
                className="h-full flex-col justify-between"
              >
                <CardHeader>
                  <CardDescription>{config.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 flex-1">
                  {config.fields.map((field) => {
                    if (isSignUp && (field === "lastName" || field === "firstName" || field === "middleName")) {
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
                          <Label htmlFor={field} className="mb-2">
                            {labels[field]} *
                          </Label>
                          <Input
                            id={field}
                            name={field}
                            type="text"
                            placeholder={placeholders[field]}
                            value={form[field]}
                            onChange={handleChange}
                            required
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
                        <Label htmlFor={field} className="mb-2">
                          {field === "email" ? "Эл. почта" : "Пароль"}
                          {isSignUp ? " *" : ""}
                        </Label>
                        <Input
                          id={field}
                          name={field}
                          type={field === "password" ? "password" : "text"}
                          placeholder={
                            field === "email"
                              ? "E-mail пользователя"
                              : "Не менее 6 символов"
                          }
                          value={form[field]}
                          onChange={handleChange}
                          required={isSignUp}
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

                <CardFooter className="mt-4 flex justify-between">
                  <Button type="submit" disabled={loading}>
                    {isSignUp
                      ? loading
                        ? "Регистрируем..."
                        : "Зарегистрироваться"
                      : loading
                        ? "Входим..."
                        : "Войти"}
                  </Button>
                  {!isSignUp && (
                    <UnderlinedLink className="dark:text-white" onClick={onForgotPassword}>
                      Забыли пароль?
                    </UnderlinedLink>
                  )}
                </CardFooter>
              </Card>
            </form>
          </TabsContent>
        ))}
      </div>
    </Tabs>
  );
}

export default AuthForm;
