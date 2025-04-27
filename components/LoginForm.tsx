"use client";

import { Button } from "./ui/button";
import { Input } from "./ui/input";

const LoginForm = () => {
  return (
    <form className="space-y-4">
      <Input placeholder="Email" type="email" required />
      <Input placeholder="Пароль" type="password" required />
      <Button type="submit" className="w-full">
        Войти
      </Button>
    </form>
  );
};

export default LoginForm;
