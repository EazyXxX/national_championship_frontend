"use client";

import { useAuthStore } from "@/shared/lib/auth";
import { usePermissionsStore } from "@/entities/user";
import { Button } from "@/shared/ui/button";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthModal } from "./AuthModal";
import { useAuthModalStore } from "../model/authModal.store";

const AuthButton = () => {
  const [mounted, setMounted] = useState(false);
  const { isAuthorized } = useAuthStore();
  const { isJudge } = usePermissionsStore();
  const openAuth = useAuthModalStore((s) => s.open);

  useEffect(() => {
    setMounted(true);
  }, []);

  // На сервере показываем кнопку "Войти" для одинакового SSR и SEO
  // После гидратации состояние обновится автоматически
  const showAuthorized = mounted && isAuthorized;
  const showJudgeButton = mounted && isAuthorized && isJudge;

  return (
    <>
      <div className="flex gap-1.5 sm:gap-2">
        {showAuthorized ? (
          <>
            {showJudgeButton && (
              <Button variant="headerButtonAlt" size="sm" asChild>
                <Link href="/admin">
                  <span className="sm:hidden">Судья</span>
                  <span className="hidden sm:inline">Панель судьи</span>
                </Link>
              </Button>
            )}
            <Button variant="headerButton" size="sm" asChild>
              <Link href="/account">
                <span className="sm:hidden">Кабинет</span>
                <span className="hidden sm:inline">Личный кабинет</span>
              </Link>
            </Button>
          </>
        ) : (
          <Button variant="headerButton" size="sm" onClick={() => openAuth()}>
            Войти
          </Button>
        )}
      </div>
      <AuthModal />
    </>
  );
};

export default AuthButton;
