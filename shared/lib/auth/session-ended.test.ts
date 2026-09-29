import { describe, expect, it } from "vitest";
import { sessionEndedReason } from "./session-ended";

describe("sessionEndedReason — причина обрыва сессии по ответу бэкенда", () => {
  it("«Session expired…» от AuthGuard = пароль изменён (sessionVersion вырос)", () => {
    expect(sessionEndedReason("Session expired, please sign in again")).toBe(
      "password-changed",
    );
  });

  it("прочие 401 = истёкшая сессия", () => {
    expect(sessionEndedReason("Invalid or expired token")).toBe("expired");
    expect(sessionEndedReason("Authorization header missing")).toBe("expired");
    expect(sessionEndedReason("")).toBe("expired");
  });

  it("переведённый на русский текст причину не подменяет", () => {
    // Именно это сообщение видит пользователь: по нему «сброс пароля»
    // не отличить от обычного истечения токена.
    expect(sessionEndedReason("Нужно войти в систему заново.")).toBe("expired");
  });
});
