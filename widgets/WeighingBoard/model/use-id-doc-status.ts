import { useEffect, useState } from "react";
import type { EventRegistrationWithUser as EventRegistration } from "@/entities/event";
import { getIdDocStatus } from "@/entities/user";

/**
 * Загружает признак наличия документа, удостоверяющего личность,
 * для каждого участника из списка регистраций на событие.
 *
 * Без документа спортсмен к взвешиванию не допускается, поэтому
 * признак проверяется лениво и единожды на пользователя. Сам файл
 * документа не запрашивается: публичный профиль ссылку больше не отдаёт,
 * статус выдаёт отдельная ручка `/users/:id/iddoc/status`.
 */
export function useIdDocStatus(eventRegistrations?: EventRegistration[]) {
  /** userId -> есть ли документ; undefined = ещё не проверялся */
  const [idDocStatus, setIdDocStatus] = useState<
    Record<string, boolean | undefined>
  >({});

  useEffect(() => {
    if (!eventRegistrations) return;
    let cancelled = false;

    const pending = eventRegistrations.filter(
      (registration) => idDocStatus[registration.user.id] === undefined,
    );
    if (pending.length === 0) return;

    void Promise.all(
      pending.map(async (registration) => {
        try {
          const status = await getIdDocStatus(registration.user.id);
          return [registration.user.id, status.hasIdDoc] as const;
        } catch {
          // Не блокируем спортсмена, если статус не удалось получить.
          return [registration.user.id, undefined] as const;
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      setIdDocStatus((prev) => {
        const next = { ...prev };
        for (const [userId, hasDoc] of results) next[userId] = hasDoc;
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventRegistrations]);

  return { idDocStatus };
}
