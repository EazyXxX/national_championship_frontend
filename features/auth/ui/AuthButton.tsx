"use client";

import { useAuthStore } from "@/shared/lib/auth";
import { useAuthReady, usePermissionsStore } from "@/entities/user";
import { User } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AuthModal } from "./AuthModal";
import { useAuthModalStore } from "../model/authModal.store";
import { pageOwnsAuthCta } from "../model/authCtaRoutes";

type AuthButtonProps = {
  collapseAuthorizedNav?: boolean;
};

const AuthButton = ({ collapseAuthorizedNav = false }: AuthButtonProps) => {
  const { isAuthorized } = useAuthStore();
  const { isJudge, isAdmin, isSuperAdmin } = usePermissionsStore();
  const ready = useAuthReady();
  const openAuth = useAuthModalStore((s) => s.open);
  // CTA принадлежит странице — шапка его не дублирует (см. authCtaRoutes).
  const pageOwnsCta = pageOwnsAuthCta(usePathname());

  const showAuthorized = ready && isAuthorized;
  const showUsersButton = showAuthorized && (isAdmin || isSuperAdmin);
  const showJudgeButton = showAuthorized && isJudge;

  return (
    <>
      {pageOwnsCta ? null : !ready ? (
        isAuthorized ? (
          <Button
            variant="sameOutline"
            size="icon"
            className="sm:w-auto sm:size-auto sm:px-3 sm:py-2 sm:bg-[var(--common-white)] sm:text-black"
            disabled
          >
            <User className="h-4 w-4 text-white sm:text-black" />
            <span className="hidden sm:inline">Личный кабинет</span>
          </Button>
        ) : (
          <Button
            variant="sameOutline"
            size="icon"
            className="invisible size-8 sm:size-9"
            disabled
            tabIndex={-1}
            aria-hidden
          />
        )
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
              <Button
                variant={
                  showUsersButton || showJudgeButton
                    ? "headerButton"
                    : "sameOutline"
                }
                size={showUsersButton || showJudgeButton ? "sm" : "icon"}
                asChild
                className={cn(
                  showUsersButton || showJudgeButton
                    ? ""
                    : "sm:w-auto sm:size-auto sm:px-3 sm:py-2 sm:bg-[var(--common-white)] sm:text-black sm:hover:bg-white/10",
                )}
              >
                <Link href="/account">
                  {showUsersButton || showJudgeButton ? (
                    <>
                      <span className="sm:hidden">Кабинет</span>
                      <span className="hidden sm:inline">Личный кабинет</span>
                    </>
                  ) : (
                    <>
                      <User className="h-4 w-4 text-white sm:text-black" />
                      <span className="hidden sm:inline">Личный кабинет</span>
                    </>
                  )}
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
