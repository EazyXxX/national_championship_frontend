import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import UnderlinedLink from "@/shared/ui/underlinedLink";
import { toast } from "sonner";
import { gql, useMutation } from "@apollo/client";
import { useState } from "react";
import { useAuthStore } from "@/features/auth/model/auth.store";

const SIGNUP_MUTATION = gql`
  mutation Signup($email: String!, $password: String!, $name: String) {
    signup(email: $email, password: $password, name: $name) {
      token
      user {
        id
        email
        name
      }
    }
  }
`;

// const SIGNIN_MUTATION = gql`
//   mutation Mutation($email: String!, $password: String!) {
//     signin(email: $email, password: $password) {
//       token
//       user {
//         id
//         email
//         name
//         avatar
//         createdAt
//         updatedAt
//       }
//     }
//   }
// `;

export function AuthForm() {
  const [form, setForm] = useState({ email: "", password: "", name: "" });
  const [signup, { loading }] = useMutation(SIGNUP_MUTATION);
  // const signin = useMutation(SIGNIN_MUTATION);
  const { setToken, token } = useAuthStore();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await signup({ variables: form });
      const token = res.data.signup.token;
      console.log("Signup successful:", res.data.signup);
      toast("Вы успешно зарегистрировались ✅", {
        position: "top-center",
        description: "Проверьте свою эл. почту для подтверждения",
      });
      setForm({ email: "", password: "", name: "" });
      localStorage.setItem("token", token);
      setToken(token);
    } catch (err) {
      toast.error("Ошибка регистрации", {
        description: "Проверьте введённые данные и попробуйте снова",
      });
      console.error("Signup error:", err);
    }
  };

  return (
    <Tabs defaultValue="sign-in" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger className="cursor-pointer" value="sign-in">
          Вход
        </TabsTrigger>
        <TabsTrigger className="cursor-pointer" value="sign-up">
          Регистрация
        </TabsTrigger>
      </TabsList>

      <TabsContent value="sign-in">
        {token && <div>авторизован ёпты</div>}

        <Card variant="transparent">
          <CardHeader>
            <CardTitle>Вход</CardTitle>
            <CardDescription>Войдите в систему</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="space-y-1 mb-4">
              <Label htmlFor="email" className="mb-2">
                Эл. почта
              </Label>
              <Input id="email" placeholder="E-mail пользователя" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password" className="mb-2">
                Пароль
              </Label>
              <Input id="password" type="password" placeholder="Ваш пароль" />
            </div>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button>Войти</Button>
            <UnderlinedLink>Забыли пароль?</UnderlinedLink>
          </CardFooter>
        </Card>
      </TabsContent>

      <TabsContent value="sign-up">
        <form onSubmit={handleSubmit}>
          <Card variant="transparent">
            <CardHeader>
              <CardTitle>Регистрация</CardTitle>
              <CardDescription>
                Зарегистрируйтесь как новый пользователь
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="space-y-1">
                <Label htmlFor="name" className="mb-2">
                  ФИО
                </Label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Имя пользователя"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="space-y-1 mb-4">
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
              <div className="space-y-1">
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
            <CardFooter>
              <Button type="submit" disabled={loading}>
                {loading ? "Регистрируем..." : "Зарегистрироваться"}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </TabsContent>
    </Tabs>
  );
}

export default AuthForm;
