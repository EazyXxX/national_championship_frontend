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
import { useMutation } from "@apollo/client";
import { useState } from "react";
import { useAuthStore } from "@/features/auth/model/auth.store";
import { SIGNUP_MUTATION, SIGNIN_MUTATION } from "./model/mutations";
import { validateEmail, minNameRegex } from "@/shared/lib/validation";

enum AuthTabs {
  signIn = "sign-in",
  signUp = "sign-up",
}

type Field = "name" | "email" | "password";
type FormData = Record<Field, string>;
type TabConfig = { description: string; fields: Field[] };

const authTabsConfig: Record<AuthTabs, TabConfig> = {
  [AuthTabs.signIn]: {
    description: "Войдите в систему",
    fields: ["email", "password"],
  },
  [AuthTabs.signUp]: {
    description: "Зарегистрируйтесь как новый пользователь",
    fields: ["name", "email", "password"],
  },
};

const initialForm: FormData = {
  name: "",
  email: "",
  password: "",
};
const initialErrors: Record<Field, string> = {
  name: "",
  email: "",
  password: "",
};

export function AuthForm({ onForgotPassword }: { onForgotPassword?: () => void }) {
  const [form, setForm] = useState<FormData>(initialForm);
  const [errors, setErrors] = useState(initialErrors);
  const [signup, { loading: signupLoading }] = useMutation(SIGNUP_MUTATION);
  const [signin, { loading: signinLoading }] = useMutation(SIGNIN_MUTATION);
  const { setToken } = useAuthStore();
  const [tab, setTab] = useState<AuthTabs>(AuthTabs.signIn);

  const isSignUp = tab === AuthTabs.signUp;
  const loading = isSignUp ? signupLoading : signinLoading;
  const { fields } = authTabsConfig[tab];

  const validators: Record<Field, (value: string) => string> = {
    name: (v) => (minNameRegex.test(v) ? "" : "Введите минимум 3 слова"),
    email: validateEmail,
    password: (v) =>
      v.length >= 6 ? "" : "Пароль должен быть не менее 6 символов",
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

    try {
      const action = isSignUp ? signup : signin;
      const variables = isSignUp
        ? form
        : { email: form.email, password: form.password };
      const result = await action({ variables });

      const token = isSignUp
        ? result.data.signup.token
        : result.data.signin.token;
      setToken(token);

      toast.success(
        isSignUp ? "Вы успешно зарегистрировались ✅" : "Вы успешно вошли ✅",
        {
          description: isSignUp
            ? "Проверьте свою эл. почту для подтверждения"
            : "Добро пожаловать!",
          position: "top-center",
        }
      );

      setForm(initialForm);
      setErrors(initialErrors);
    } catch (err) {
      toast.error(isSignUp ? "Ошибка регистрации" : "Ошибка входа", {
        description: "Проверьте введённые данные и попробуйте снова",
      });
      console.error(err);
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
                  {config.fields.map((field) => (
                    <div key={field} className="space-y-1 mb-4">
                      <Label htmlFor={field} className="mb-2">
                        {field === "name"
                          ? "ФИО"
                          : field === "email"
                            ? "Эл. почта"
                            : "Пароль"}
                      </Label>
                      <Input
                        id={field}
                        name={field}
                        type={field === "password" ? "password" : "text"}
                        placeholder={
                          field === "name"
                            ? "Фамилия Имя Отчество"
                            : field === "email"
                              ? "E-mail пользователя"
                              : "Не менее 6 символов"
                        }
                        value={form[field]}
                        onChange={handleChange}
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
                  ))}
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
