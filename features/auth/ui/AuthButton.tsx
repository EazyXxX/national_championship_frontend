"use client";

import { useAuthStore } from "@/shared/lib/auth";
import { useAuthReady, usePermissionsStore } from "@/entities/user";
import { Button } from "@/shared/ui/button";
import Link from "next/link";
import { AuthModal } from "./AuthModal";
import { useAuthModalStore } from "../model/authModal.store";

type AuthButtonProps = {
  collapseAuthorizedNav?: boolean;
};

const AuthButton = ({ collapseAuthorizedNav = false }: AuthButtonProps) => {
  const { isAuthorized } = useAuthStore();
  const { isJudge } = usePermissionsStore();
  const ready = useAuthReady();
  const openAuth = useAuthModalStore((s) => s.open);

  const showAuthorized = ready && isAuthorized;
  const showJudgeButton = showAuthorized && isJudge;

  return (
    <>
      {!ready ? (
        <Button
          variant="sameOutline"
          size="icon"
          className="invisible size-8 sm:size-9"
          disabled
          tabIndex={-1}
          aria-hidden
        />
      ) : (
        <div
          className={
            showAuthorized && collapseAuthorizedNav
              ? "hidden gap-1.5 sm:gap-2 lg:flex"
              : "flex gap-1.5 sm:gap-2"
          }
        >
          {showAuthorized ? (
            <>
              {showJudgeButton && (
                <Button variant="headerButtonAlt" size="sm" asChild>
                  <Link href="/admin">Панель судьи</Link>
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
      )}
      <AuthModal />
    </>
  );
};

export default AuthButton;
