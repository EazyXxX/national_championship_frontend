/**
 * Причина обрыва сессии, разобранная из ответа `apiFetch`.
 *
 * AuthGuard отвечает «Session expired» только при несовпадении claim `ver` с
 * `user.sessionVersion` (пароль сменили); прочие 401 — просто истёкшая сессия.
 * Разбор идёт по сырому сообщению: в UI оно уже переведено на русский, и
 * причину больше не различить.
 */
export type SessionEndedReason = "password-changed" | "expired";

export function sessionEndedReason(
  rawServerMessage: string,
): SessionEndedReason {
  return /session expired/i.test(rawServerMessage)
    ? "password-changed"
    : "expired";
}
