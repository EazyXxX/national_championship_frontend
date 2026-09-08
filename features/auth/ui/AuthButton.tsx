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
  const { isJudge, isAdmin, isSuperAdmin } = usePermissionsStore();
  const ready = useAuthReady();
  const openAuth = useAuthModalStore((s) => s.open);

  const showAuthorized = ready && isAuthorized;
  const showUsersButton = showAuthorized && (isAdmin || isSuperAdmin);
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
              ? "hidden items-center gap-1.5 sm:gap-2 xl:flex"
              : "flex items-center gap-1.5 sm:gap-2"
          }
        >
          {showAuthorized ? (
            <>
              {showUsersButton ? (
                <Button variant="headerButtonAlt" size="sm" asChild>
                  <Link href="/admin/users">Управление пользователями</Link>
                </Button>
              ) : null}
              {showJudgeButton ? (
                <Button variant="headerButtonAlt" size="sm" asChild>
                  <Link href="/admin">
                    <span className="sm:hidden">Соревнования</span>
                    <span className="hidden sm:inline">Мои соревнования</span>
                  </Link>
                </Button>
              ) : null}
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
