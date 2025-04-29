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

enum AuthTabs {
  signIn = "sign-in",
  signUp = "sign-up",
}

const minNameRegex = /^\s*\S+(?:\s+\S+){1,}\s*$/;

const AuthForm = () => {
  const [form, setForm] = useState({ email: "", password: "", name: "" });
  const [signup, { loading: signupLoading }] = useMutation(SIGNUP_MUTATION);
  const [signin, { loading: signinLoading }] = useMutation(SIGNIN_MUTATION);
  const { setToken } = useAuthStore();
  const [tab, setTab] = useState<AuthTabs>(AuthTabs.signIn);

  const validateFullName = (name: string): boolean => {
    return minNameRegex.test(name.trim());
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSignUp = async () => {
    try {
      const res = await signup({ variables: form });
      const token = res.data.signup.token;
      toast.success("Вы успешно зарегистрировались ✅", {
        description: "Проверьте свою эл. почту для подтверждения",
        position: "top-center",
      });
      localStorage.setItem("token", token);
      setToken(token);
      setForm({ email: "", password: "", name: "" });
    } catch (err) {
      toast.error("Ошибка регистрации", {
        description: "Проверьте введённые данные и попробуйте снова",
      });
      console.error("Signup error:", err);
    }
  };

  const handleSignIn = async () => {
    try {
      const res = await signin({
        variables: { email: form.email, password: form.password },
      });
      const token = res.data.signin.token;
      toast.success("Вы успешно вошли ✅", {
        description: "Добро пожаловать!",
        position: "top-center",
      });
      localStorage.setItem("token", token);
      setToken(token);
      setForm({ email: "", password: "", name: "" });
    } catch (err) {
      toast.error("Ошибка входа", {
        description: "Проверьте эл. почту и пароль и попробуйте снова",
      });
      console.error("Signin error:", err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === AuthTabs.signUp) {
      if (!validateFullName(form.name)) {
        toast.error("Неверный формат ФИО. Введите минимум 2 слова");
        return;
      }
      await handleSignUp();
    } else {
      await handleSignIn();
    }
  };

  return (
    <Tabs
      defaultValue={AuthTabs.signIn}
      value={tab}
      onValueChange={(val) => setTab(val as AuthTabs)}
      className="w-full"
    >
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value={AuthTabs.signIn}>Вход</TabsTrigger>
        <TabsTrigger value={AuthTabs.signUp}>Регистрация</TabsTrigger>
      </TabsList>

      <div className="min-h-[24rem]">
        <TabsContent value={AuthTabs.signIn} className="h-full">
          <form
            onSubmit={handleSubmit}
            className="h-full flex flex-col justify-between"
          >
            <Card
              variant="transparent"
              className="h-full flex flex-col justify-between"
            >
              <CardHeader>
                <CardDescription>Войдите в систему</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 flex-1 h-[200px]">
                <div className="space-y-1 mb-3">
                  <Label htmlFor="email" className="mb-2">
                    Эл. почта
                  </Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="E-mail пользователя"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-1 mb-3">
                  <Label htmlFor="password" className="mb-2">
                    Пароль
                  </Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Ваш пароль"
                    value={form.password}
                    onChange={handleChange}
                    required
                  />
                </div>
              </CardContent>
              <CardFooter className="flex justify-between mt-4">
                <Button type="submit" disabled={signinLoading}>
                  {signinLoading ? "Входим..." : "Войти"}
                </Button>
                <UnderlinedLink className="dark:text-white">
                  Забыли пароль?
                </UnderlinedLink>
              </CardFooter>
            </Card>
          </form>
        </TabsContent>

        <TabsContent value={AuthTabs.signUp} className="h-full">
          <form
            onSubmit={handleSubmit}
            className="h-full flex flex-col justify-between"
          >
            <Card
              variant="transparent"
              className="h-full flex flex-col justify-between"
            >
              <CardHeader>
                <CardDescription>
                  Зарегистрируйтесь как новый пользователь
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 flex-1 h-[200px]">
                <div className="space-y-1 mb-3">
                  <Label htmlFor="name" className="mb-2">
                    ФИО
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="Фамилия Имя Отчество"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-1 mb-3">
                  <Label htmlFor="email" className="mb-2">
                    Эл. почта
                  </Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="E-mail пользователя"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-1 mb-3">
                  <Label htmlFor="password" className="mb-2">
                    Пароль
                  </Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    placeholder="Не менее 6 символов"
                    value={form.password}
                    onChange={handleChange}
                    required
                  />
                </div>
              </CardContent>
              <CardFooter className="mt-4">
                <Button type="submit" disabled={signupLoading}>
                  {signupLoading ? "Регистрируем..." : "Зарегистрироваться"}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </TabsContent>
      </div>
    </Tabs>
  );
};

export default AuthForm;
