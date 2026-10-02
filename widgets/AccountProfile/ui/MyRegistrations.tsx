"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { Loader } from "@/shared/ui/loader";
import { BoardError } from "@/shared/ui/board-error";
import { formatDateTimeRu } from "@/shared/lib/date/formatDate";
import {
  formatEventTitle,
  getMyEventRegistrations,
  type EventRegistrationDto,
} from "@/entities/event";

type MyRegistrationsProps = {
  userId: string;
};

export function MyRegistrations({ userId }: MyRegistrationsProps) {
  const [registrations, setRegistrations] = useState<
    EventRegistrationDto[] | undefined
  >(undefined);
  const [error, setError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setRegistrations(undefined);
    setError(null);
    void getMyEventRegistrations()
      .then((list) => {
        if (!cancelled) setRegistrations(list ?? []);
      })
      .catch((err) => {
        console.error(err);
        // Сбой отделяем от пустого списка: иначе «вы пока не зарегистрированы»
        // выглядело бы как ошибка, и повторить запрос было бы нечем.
        if (!cancelled) {
          setError(err);
          setRegistrations([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  return (
    <div className="rounded-xl bg-white p-4 shadow-lg dark:bg-zinc-900 sm:rounded-2xl sm:p-6 lg:p-8">
      <h2 className="mb-4 text-base font-bold sm:text-xl">Мои регистрации</h2>
      {error ? (
        <BoardError
          error={error}
          fallback="Не удалось загрузить регистрации."
          onRetry={() => setReloadKey((key) => key + 1)}
          // Блок живёт внутри карточки профиля: сохраняем прежний компактный вид.
          className="border-0 bg-transparent p-0 text-sm"
        />
      ) : registrations === undefined ? (
        <div className="flex justify-center py-4">
          <Loader size="md" label="Загрузка регистраций..." />
        </div>
      ) : registrations.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">
          Вы пока не зарегистрированы ни на одно событие.
        </p>
      ) : (
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {registrations.map((reg) => {
            if (!reg.event) return null;
            const { date, time } = formatDateTimeRu(reg.event.date ?? "");
            return (
              <li
                key={reg.id}
                className="flex flex-col gap-2.5 py-3.5 md:flex-row md:items-start md:gap-3 md:px-2"
              >
                <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-md bg-blue-100 px-3 py-1.5 dark:bg-blue-900 md:h-12 md:w-[4.75rem] md:flex-col md:justify-center md:gap-0 md:px-1.5 md:py-0">
                  <span className="text-sm font-semibold leading-tight text-blue-800 dark:text-blue-200 md:text-xs">
                    {date}
                  </span>
                  {time ? (
                    <span className="text-sm font-medium leading-tight text-blue-800 dark:text-blue-200 md:mt-0.5 md:text-[11px] md:font-semibold">
                      <span className="md:hidden">в {time}</span>
                      <span className="hidden md:inline">{time}</span>
                    </span>
                  ) : null}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/events/${reg.event.id}`}
                    className="text-sm font-semibold leading-snug text-blue-700 [overflow-wrap:anywhere] hover:underline dark:text-blue-300 sm:text-base"
                  >
                    {formatEventTitle(reg.event.title)}
                  </Link>
                  {reg.event.location ? (
                    <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-snug text-gray-500 dark:text-gray-400">
                      <MapPin
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-500"
                        aria-hidden
                      />
                      <span className="min-w-0 [overflow-wrap:anywhere]">
                        {reg.event.location}
                      </span>
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
