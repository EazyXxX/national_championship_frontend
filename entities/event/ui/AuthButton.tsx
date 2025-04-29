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
import { useEffect, useState } from "react";
import AuthForm from "@/features/auth";
import Link from "next/link";

const AuthButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { isAuthorized } = useAuthStore();

  useEffect(() => {
    if (isAuthorized) {
      setIsOpen(false);
    }
  }, [isAuthorized]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {isAuthorized ? (
        <Link href="/account">
          <Button className="md:ml-6 xl:ml-0 text-black bg-[var(--common-white)] hover:text-black hover:bg-[var(--common-white-80)]">
            Личный кабинет
          </Button>
        </Link>
      ) : (
        <DialogTrigger asChild>
          <Button className="md:ml-6 xl:ml-0 text-black bg-[var(--common-white)] hover:text-black hover:bg-[var(--common-white-80)]">
            Войти
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[550px] h-[500px]">
        <DialogHeader>
          <DialogTitle>Авторизация</DialogTitle>
        </DialogHeader>
        <AuthForm />
      </DialogContent>
    </Dialog>
  );
};

export default AuthButton;
