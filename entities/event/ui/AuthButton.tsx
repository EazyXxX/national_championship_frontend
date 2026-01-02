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
import ForgotPasswordDialog from "@/features/auth/ForgotPasswordDialog";

const AuthButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { isAuthorized } = useAuthStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isAuthorized) {
      setIsOpen(false);
    }
  }, [isAuthorized]);

  // На сервере показываем кнопку "Войти" для одинакового SSR и SEO
  // После гидратации состояние обновится автоматически
  const showAuthorized = mounted && isAuthorized;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        {showAuthorized ? (
          <Link href="/account">
            <Button className="md:ml-6 xl:ml-0 text-black dark:text-black bg-[var(--common-white)] hover:text-black hover:bg-[var(--common-white-80)]">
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
        <DialogContent className="sm:max-w-[550px] h-[580px] justify-items-start block">
          <DialogHeader className="mb-6">
            <DialogTitle>Авторизация</DialogTitle>
          </DialogHeader>
          <AuthForm onForgotPassword={() => { setIsOpen(false); setIsForgotOpen(true); }} />
        </DialogContent>
      </Dialog>
      <ForgotPasswordDialog open={isForgotOpen} onOpenChange={setIsForgotOpen} />
    </>
  );
};

export default AuthButton;
