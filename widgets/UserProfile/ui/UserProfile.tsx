"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { CheckCircle, AlertCircle, Trophy } from "lucide-react";
import {
  getPublicProfile,
  type PublicUserProfile,
} from "@/entities/user";
import { normalizeMediaUrl } from "@/shared/config/api";
import { UserAwards } from "./UserAwards";

const UserProfile = () => {
  const params = useParams();
  const userId = params?.id as string;

  const [user, setUser] = useState<PublicUserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    getPublicProfile(userId)
      .then((profile) => {
        if (!cancelled) setUser(profile);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setUser(null);
          setError(err instanceof Error ? err.message : "Ошибка загрузки");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="rounded-lg border border-red-400 bg-red-100 px-4 py-3 text-red-700">
          <p>Ошибка: {error}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="rounded-lg border border-yellow-400 bg-yellow-100 px-4 py-3 text-yellow-700">
          <p>Пользователь не найден</p>
        </div>
      </div>
    );
  }

  const isEmailVerified = "emailVerified" in user && user.emailVerified;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header Card */}
      <div className="overflow-hidden rounded-lg bg-white shadow-sm dark:bg-gray-800 sm:rounded-xl">
        <div className="relative bg-gradient-to-br from-[var(--main-blue)] to-[var(--secondary-blue)] px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-4 border-white shadow-md sm:h-20 sm:w-20 dark:border-gray-700">
              <Image
                src={normalizeMediaUrl(user.avatar) || "/pankr_mock.png"}
                alt={user.name || "Пользователь"}
                fill
                className="object-cover"
                priority
              />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-base font-bold text-white sm:text-lg">
                {user.name || "Без имени"}
              </h1>
              {user.organization && (
                <p className="truncate text-xs text-white/75 sm:text-sm">
                  {user.organization}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid gap-3 sm:grid-cols-2">
        {/* Email */}
        <div className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-600 dark:text-gray-400">Email</p>
          <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
            {user.email}
          </p>
          {typeof isEmailVerified === "boolean" && (
            <div
              className={`flex items-center gap-1 text-xs font-medium ${
                isEmailVerified
                  ? "text-green-600 dark:text-green-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
                {isEmailVerified ? (
                  <>
                    <CheckCircle className="h-3 w-3" />
                    Подтвержден
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3 w-3" />
                    Не подтвержден
                  </>
                )}
              </div>
            )}
        </div>

        {/* ID Document Status */}
        <div className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs text-gray-600 dark:text-gray-400">Документ</p>
          <div className="flex items-center gap-1.5">
              {user.idDoc ? (
                <>
                  <CheckCircle className="h-3 w-3 text-green-600 dark:text-green-400" />
                  <span className="text-xs font-medium text-green-600 dark:text-green-400">
                    Загружен
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                    Не загружен
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

      {/* Awards Section */}
      <div className="rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center gap-2.5 border-b border-gray-200 px-3 py-2.5 dark:border-gray-700 sm:px-4 sm:py-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/40">
            <Trophy className="h-4 w-4 text-amber-700 dark:text-amber-300" />
          </div>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">Награды</h2>
        </div>
        <div className="p-3 sm:p-4">
          <UserAwards userId={user.id} userName={user.name} />
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
