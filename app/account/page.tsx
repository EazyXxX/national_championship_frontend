"use client";

import { ME_QUERY } from "@/features/account/models/query/queries";
import { useQuery } from "@apollo/client";
import Image from "next/image";

export default function Account() {
  const { data: meData, loading, error } = useQuery(ME_QUERY);

  if (loading) {
    return (
      <main className="p-10 flex justify-center items-center min-h-screen">
        <p className="text-lg text-muted-foreground">Загрузка профиля...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="p-10 flex justify-center items-center min-h-screen">
        <p className="text-lg text-red-500">Ошибка загрузки: {error.message}</p>
      </main>
    );
  }

  if (!meData?.me) {
    return (
      <main className="p-10 flex justify-center items-center min-h-screen">
        <p className="text-lg text-gray-500">Нет данных о пользователе</p>
      </main>
    );
  }

  const { name, email, avatar, createdAt } = meData.me;

  return (
    <main className="p-10 flex justify-center">
      <div className="bg-white dark:bg-zinc-900 shadow-lg rounded-2xl p-8 w-full max-w-2xl">
        <div className="flex items-center gap-6 mb-8">
          {avatar ? (
            <Image
              src={avatar}
              alt="Аватар пользователя"
              width={96}
              height={96}
              className="rounded-full object-cover"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-gray-300 dark:bg-zinc-700 flex items-center justify-center text-3xl font-semibold text-white">
              {name?.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold">{name}</h1>
            <p className="text-gray-500 dark:text-gray-400">{email}</p>
          </div>
        </div>

        <div className="space-y-4 text-gray-700 dark:text-gray-300">
          <div className="flex justify-between">
            <span className="font-semibold">Дата регистрации:</span>
            <span>{new Date(createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </main>
  );
}
