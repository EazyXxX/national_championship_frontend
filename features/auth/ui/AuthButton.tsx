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
        <Button variant="headerButton" onClick={() => openAuth()}>
          Войти
        </Button>
      )}
      <AuthModal />
    </>
  );
};

export default AuthButton;
