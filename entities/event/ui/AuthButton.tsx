"use client";

import { useAuthStore } from "@/features/auth/model/auth.store";
import { usePermissionsStore } from "@/entities/user/permissions/store/permissionsStore";
import { Button } from "@/shared/ui/button";
import { Modal } from "@/shared/ui/modal";
import { useEffect, useState } from "react";
import AuthForm from "@/features/auth";
import Link from "next/link";
import ForgotPasswordDialog from "@/features/auth/ForgotPasswordDialog";

const AuthButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { isAuthorized } = useAuthStore();
  const { isJudge } = usePermissionsStore();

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
  const showJudgeButton = mounted && isAuthorized && isJudge;

  return (
    <>
      {showAuthorized ? (
        <div className="flex gap-2">
          {showJudgeButton && (
            <Link href="/admin">
              <Button variant="headerButtonAlt">
                Панель судьи
              </Button>
            </Link>
          )}
          <Link href="/account">
            <Button variant="headerButton">
              Личный кабинет
            </Button>
          </Link>
        </div>
      ) : (
        <Modal
          open={isOpen}
          onOpenChange={setIsOpen}
          title="Авторизация"
          contentClassName="sm:max-w-[550px] h-[580px] justify-items-start block"
          headerClassName="mb-6"
          trigger={
            <Button variant="headerButton">
              Войти
            </Button>
          }
        >
          <AuthForm onForgotPassword={() => { setIsOpen(false); setIsForgotOpen(true); }} />
        </Modal>
      )}
      <ForgotPasswordDialog open={isForgotOpen} onOpenChange={setIsForgotOpen} />
    </>
  );
};

export default AuthButton;
