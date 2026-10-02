"use client";

import { useParams } from "next/navigation";
import Image from "next/image";
import { Building2, Trophy, User } from "lucide-react";
import { EVENT_PAGE_SURFACE_CLASS } from "@/entities/event";
import {
  isPlatformAdmin,
  useMe,
  usePublicProfile,
  useUserProfile,
} from "@/entities/user";
import { normalizeMediaUrl } from "@/shared/config/api";
import { Loader } from "@/shared/ui/loader";
import { BoardError } from "@/shared/ui/board-error";
import { ProfileMetaList } from "./ProfileMetaList";
import { UserAwards } from "./UserAwards";

const UserProfile = () => {
  const params = useParams();
  const userId = params?.id as string;
  const { me } = useMe();
  const isAdmin = isPlatformAdmin(me);

  const { data: user, loading, error, refetch } = usePublicProfile(userId);

  /*
   * Публичная карточка не содержит ни email, ни признака документа (152-ФЗ):
   * админ добирает их полной ручкой `GET /users/:id`, которая отдаёт и `idDoc`.
   */
  const { data: adminProfile, refetch: refetchAdminProfile } = useUserProfile(
    userId,
    isAdmin,
  );

  const retry = async () => {
    await Promise.all([refetch(), refetchAdminProfile()]);
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader size="lg" label="Загрузка профиля..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center px-4">
        <BoardError
          error={error}
          fallback="Не удалось загрузить профиль."
          onRetry={retry}
          // BoardError по умолчанию выглядит иначе: профилю нужны мягкая
          // красная подложка и мелкий текст, поэтому стили задаются явно.
          className="rounded-xl border-red-300/80 bg-red-50 text-sm text-red-800 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-200"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center px-4">
        <div className="rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-50">
          <p>Пользователь не найден</p>
        </div>
      </div>
    );
  }

  const avatarSrc = normalizeMediaUrl(user.avatar) || "/pankr_mock.png";

  /* Почта и признак документа приходят только из админской ручки. */
  const metaUser = {
    email: adminProfile?.email,
    emailVerified: adminProfile?.emailVerified,
  };

  return (
    <>
      <div className={`overflow-hidden rounded-lg ${EVENT_PAGE_SURFACE_CLASS}`}>
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="mb-0 flex flex-col items-center gap-4 pb-6 text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full ring-1 ring-black/15 dark:ring-white/20 sm:h-20 sm:w-20">
              <Image
                src={avatarSrc}
                alt={user.name || "Пользователь"}
                fill
                className="object-cover"
                priority
              />
            </div>

            <div className="min-w-0">
              <h1 className="text-2xl font-bold break-words text-foreground sm:text-3xl">
                {user.name || "Без имени"}
              </h1>
              {user.organization ? (
                <p className="mt-2 flex items-start justify-center gap-2 text-foreground/80 sm:justify-start">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span className="min-w-0 break-words">
                    {user.organization}
                  </span>
                </p>
              ) : (
                <p className="mt-2 flex items-start justify-center gap-2 text-foreground/80 sm:justify-start">
                  <User className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span>Участник</span>
                </p>
              )}
            </div>
          </div>

          {isAdmin && (
            <ProfileMetaList
              user={metaUser}
              hasIdDoc={Boolean(adminProfile?.idDoc)}
            />
          )}
        </div>
      </div>

      {/* Отдельные секции (справки, файлы) — по аналогии с «Награды» ниже. */}

      <div
        className={`mt-6 rounded-lg p-4 sm:mt-8 sm:p-6 lg:p-8 ${EVENT_PAGE_SURFACE_CLASS}`}
      >
        <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-foreground sm:text-2xl">
          <Trophy
            className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden
          />
          Награды
        </h2>
        <UserAwards userId={user.id} userName={user.name} />
      </div>
    </>
  );
};

export default UserProfile;
