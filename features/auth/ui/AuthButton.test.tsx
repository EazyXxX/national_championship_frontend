import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import AuthButton from "./AuthButton";
import { ApiError, apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { useAuthStore } from "@/shared/lib/auth";

// Стор авторизации, permissionsStore и useAuthReady настоящие; подменены путь и транспорт.
const pathname = vi.hoisted(() => ({ current: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
}));

vi.mock("@/shared/api/http", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/api/http")>();
  return { ...actual, apiFetch: vi.fn() };
});

const apiFetchMock = vi.mocked(apiFetch);

function renderButton() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AuthButton />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  pathname.current = "/";
  // Сессия без пользователя: /auth/me отвечает 401.
  apiFetchMock.mockRejectedValue(
    new ApiError("Нужно войти в систему заново.", 401),
  );
  useAuthStore.setState({
    isAuthorized: false,
    token: null,
    hasHydrated: true,
    sessionEndedReason: null,
  });
});

describe("AuthButton — CTA шапки", () => {
  it("на обычной странице гость видит «Войти»", async () => {
    renderButton();

    expect(
      await screen.findByRole("button", { name: "Войти" }),
    ).toBeInTheDocument();
  });

  it("на странице смены пароля шапка CTA не дублирует", () => {
    pathname.current = "/reset-password";
    renderButton();

    expect(screen.queryByRole("button", { name: "Войти" })).toBeNull();
  });

  it("на подтверждении почты шапка CTA не дублирует", () => {
    pathname.current = "/verify-email";
    renderButton();

    expect(screen.queryByRole("button", { name: "Войти" })).toBeNull();
  });

  it("в кабинете «Личный кабинет» не дублируется", () => {
    pathname.current = "/account";
    useAuthStore.setState({
      isAuthorized: true,
      token: "jwt-token",
      hasHydrated: true,
      sessionEndedReason: null,
    });
    renderButton();

    expect(screen.queryByRole("link", { name: /Личный кабинет/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Войти" })).toBeNull();
  });

  it("запрос профиля действительно уходит на /auth/me", async () => {
    pathname.current = "/";
    useAuthStore.setState({
      isAuthorized: true,
      token: "jwt-token",
      hasHydrated: true,
      sessionEndedReason: null,
    });
    renderButton();

    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith(endpoints.auth.me),
    );
  });
});
