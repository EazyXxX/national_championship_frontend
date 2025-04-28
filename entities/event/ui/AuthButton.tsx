"use client";

import { useAuthStore } from "@/features/auth/model/auth.store";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { useState } from "react";
import AuthForm from "@/features/auth/ui/AuthForm";

const AuthButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { isAuthorized } = useAuthStore();

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="md:ml-6 xl:ml-0 text-black bg-[var(--common-white)] hover:text-black hover:bg-[var(--common-white-80)]">
          {isAuthorized ? "Личный кабинет" : "Войти"}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px] h-[480px]">
        <DialogHeader>
          <DialogTitle>Авторизация</DialogTitle>
        </DialogHeader>
        <AuthForm />
      </DialogContent>
    </Dialog>
  );
};

export default AuthButton;
