"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Info } from "lucide-react";
import { IdDocumentUploader, useMe } from "@/entities/user";
import { Loader } from "@/shared/ui/loader";
import { ConfirmModal } from "@/shared/ui/confirm-modal";
import {
  AuthForm,
  ForgotPasswordDialog,
  resolveNextPath,
  useAuthStore,
  VerifyEmailNotice,
} from "@/features/auth";
import { MyRegistrations } from "./MyRegistrations";
import { MyAwards } from "./MyAwards";
import { ProfileAvatar } from "./ProfileAvatar";
import { ProfileEditFields } from "./ProfileEditFields";

export default function Account() {
  const { me, loading, error, refetch } = useMe();
  const router = useRouter();
  const returnTo = resolveNextPath(useSearchParams().get("next"));
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const logout = useAuthStore((s) => s.logout);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");

  if (loading && !me) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center">
        <Loader size="lg" label="Загрузка профиля..." />
      </main>
    );
  }
  if (error) return <main>Ошибка: {error.message}</main>;
  if (!me) {
    return (
      <main className="flex justify-center">
        <div className="w-full max-w-[550px]">
          <AuthForm
            onForgotPassword={(email) => {
              setForgotEmail(email);
              setIsForgotOpen(true);
            }}
          />
          <ForgotPasswordDialog
            open={isForgotOpen}
            email={forgotEmail}
            onOpenChange={setIsForgotOpen}
          />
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
        {me.emailVerified === false && (
          <VerifyEmailNotice email={email} />
        )}
        {me.emailVerified && (profileIncomplete || returnTo) && (
          <div className="rounded-xl border border-blue-300/80 bg-blue-50 px-4 py-3 text-sm text-blue-950 dark:border-blue-700/70 dark:bg-blue-950/40 dark:text-blue-50">
            <div className="flex min-w-0 items-start gap-2.5">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-200"
                aria-hidden
              />
              <div className="min-w-0">
                {profileIncomplete && <p>Заполните данные профиля.</p>}
                {returnTo && (
                  <Link
                    href={returnTo}
                    className={`${profileIncomplete ? "mt-2 " : ""}inline-block text-blue-800 underline-offset-2 hover:underline dark:text-blue-200`}
                  >
                    Вернуться к событию
                  </Link>
                )}
              </div>
            </div>
          </div>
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
          disabled={me.emailVerified === false}
          onUpdated={() => {
            void refetch();
          }}
        />
        <MyAwards userId={me.id} userName={name} email={email} />
        <ConfirmModal
          open={isLogoutModalOpen}
          onOpenChange={setIsLogoutModalOpen}
          title="Подтверждение выхода"
          description="Вы действительно хотите выйти из учётной записи?"
          confirmLabel="Выйти"
          variant="destructive"
          onConfirm={handleLogout}
        />
      </div>
    </main>
  );
}
