"use client";

import { Button } from "./ui/button";
import { Input } from "./ui/input";

const RegisterForm = () => {
  return (
    <form className="space-y-4">
      <Input placeholder="Имя" required />
      <Input placeholder="Email" type="email" required />
      <Input placeholder="Пароль" type="password" required />
      <Button type="submit" className="w-full">
        Зарегистрироваться
      </Button>
    </form>
  );
};

export default RegisterForm;
