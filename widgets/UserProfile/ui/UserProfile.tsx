"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { Mail, Calendar, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { formatDate } from "@/shared/lib/date/formatDate";
import {
  getPublicProfile,
  type PublicUserProfile,
} from "@/entities/user";
import { normalizeMediaUrl } from "@/shared/config/api";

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
    <div className="space-y-4 sm:space-y-6">
      {/* Header Card */}
      <div className="overflow-hidden rounded-lg bg-white shadow-md dark:bg-gray-800 sm:rounded-xl">
        <div className="relative h-32 bg-gradient-to-br from-[var(--main-blue)] to-[var(--secondary-blue)] sm:h-40">
          <div className="absolute inset-0 flex flex-col items-start justify-end p-3 sm:p-4 md:flex-row md:items-end md:gap-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-4 border-white shadow-lg sm:h-28 sm:w-28 dark:border-gray-800">
              <Image
                src={normalizeMediaUrl(user.avatar) || "/pankr_mock.png"}
                alt={user.name || "Пользователь"}
                fill
                className="object-cover"
                priority
              />
            </div>
            <div className="min-w-0 pb-2 md:flex-1">
              <h1 className="truncate text-lg font-bold text-white sm:text-2xl md:text-3xl">
                {user.name || "Без имени"}
              </h1>
              {user.organization && (
                <p className="truncate text-sm text-white/80 sm:text-base">
                  {user.organization}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {/* Email */}
        <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-4">
          <div className="flex gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-sm">
                Email
              </p>
              <p className="truncate text-sm font-medium text-gray-900 dark:text-white sm:text-base">
                {user.email}
              </p>
              {typeof isEmailVerified === "boolean" && (
                <div
                  className={`mt-1.5 flex items-center gap-1 text-xs font-medium ${
                    isEmailVerified
                      ? "text-green-600 dark:text-green-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {isEmailVerified ? (
                    <>
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>Подтвержден</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Не подтвержден</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Registration Date */}
        <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-4">
          <div className="flex gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
              <Calendar className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-sm">
                Дата регистрации
              </p>
              <p className="text-sm font-medium text-gray-900 dark:text-white sm:text-base">
                {formatDate(user.createdAt, {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>

        {/* Last Update */}
        {user.updatedAt !== user.createdAt && (
          <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-4">
            <div className="flex gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900/30">
                <Clock className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 sm:text-sm">
                  Последнее обновление
                </p>
                <p className="text-sm font-medium text-gray-900 dark:text-white sm:text-base">
                  {formatDate(user.updatedAt, {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfile;
