"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { IdDocumentUploader, useMe } from "@/entities/user";
import { Loader } from "@/shared/ui/loader";
import {
  NoticeBanner,
  noticeBannerLinkClassName,
} from "@/shared/ui/notice-banner";
import { BoardError } from "@/shared/ui/board-error";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import { Button } from "@/shared/ui/button";
import {
  resolveNextPath,
  useAuthModalStore,
  useAuthStore,
  VerifyEmailNotice,
} from "@/features/auth";
import { MyRegistrations } from "./MyRegistrations";
import { MyAwards } from "./MyAwards";
import { ProfileAvatar } from "./ProfileAvatar";
import { ProfileEditFields } from "./ProfileEditFields";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { DangerZoneSection } from "./DangerZoneSection";

export default function Account() {
  const { me, loading, error, refetch } = useMe();
  const router = useRouter();
  const returnTo = resolveNextPath(useSearchParams().get("next"));
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const logout = useAuthStore((s) => s.logout);
  const openAuth = useAuthModalStore((s) => s.open);
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);

  if (loading && !me) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center">
        <Loader size="lg" label="Загрузка профиля..." />
      </main>
    );
  }
  if (error) {
    return (
      <main className="flex justify-center">
        <BoardError
          error={error}
          fallback="Не удалось загрузить профиль."
          onRetry={refetch}
          className="w-full max-w-[550px] px-4"
        />
      </main>
    );
  }
  if (!me) {
    // Форма входа живёт в AuthModal — здесь только точка входа для гостя.
    return (
      <main className="flex justify-center">
        <div className="w-full max-w-[550px] rounded-2xl bg-white p-6 text-center shadow-lg dark:bg-zinc-900 sm:p-8">
          <h1 className="text-2xl font-bold">Личный кабинет</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Войдите или зарегистрируйтесь — заявки, документы и награды появятся
            здесь.
          </p>
          <Button
            type="button"
            className="mt-6 h-11 w-full sm:h-9"
            onClick={() => openAuth()}
          >
            Войти или зарегистрироваться
          </Button>
        </div>
      </main>
    );
  }

  const { name, email, avatar, idDoc } = me;
  const profileIncomplete = !me.gender?.trim() || !me.dateOfBirth?.trim();

  const handleLogout = () => {
    localStorage.removeItem("token");
    logout();
    router.push("/");
  };

  return (
    <main>
      <div className="w-full space-y-6 sm:space-y-8">
        {me.emailVerified === false && <VerifyEmailNotice email={email} />}
        {me.emailVerified && (profileIncomplete || returnTo) && (
          <NoticeBanner
            variant="recommended"
            message={
              profileIncomplete
                ? "Заполните данные профиля."
                : "Вы можете вернуться к событию."
            }
            action={
              returnTo ? (
                <Link
                  href={returnTo}
                  className={noticeBannerLinkClassName("recommended")}
                >
                  Вернуться к событию
                </Link>
              ) : null
            }
          />
        )}
        <div className="rounded-xl bg-white p-4 shadow-lg dark:bg-zinc-900 sm:rounded-2xl sm:p-6 lg:p-8">
          <ProfileAvatar
            name={name}
            email={email}
            avatar={avatar}
            onUpdated={refetch}
          />
          <ProfileEditFields
            organization={me.organization}
            gender={me.gender}
            dateOfBirth={me.dateOfBirth}
            onSaved={refetch}
            onLogoutClick={() => setIsLogoutModalOpen(true)}
          />
        </div>
        <MyRegistrations userId={me.id} />
        <IdDocumentUploader
          currentUrl={idDoc}
          userId={me.id}
          disabled={me.emailVerified === false}
          onUpdated={() => {
            void refetch();
          }}
        />
        <MyAwards />
        <DangerZoneSection
          onDeleteAccountClick={() => setIsDeleteAccountOpen(true)}
        />
        <ConfirmModal
          open={isLogoutModalOpen}
          onOpenChange={setIsLogoutModalOpen}
          title="Подтверждение выхода"
          description="Вы действительно хотите выйти из учётной записи?"
          confirmLabel="Выйти"
          variant="destructive"
          onConfirm={handleLogout}
        />
        <DeleteAccountDialog
          open={isDeleteAccountOpen}
          onOpenChange={setIsDeleteAccountOpen}
          email={email}
        />
      </div>
    </main>
  );
}
