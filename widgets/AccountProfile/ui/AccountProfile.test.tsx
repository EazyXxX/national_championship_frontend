import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import Account from "./AccountProfile";
import { useAuthModalStore } from "@/features/auth";
import { useAuthStore } from "@/shared/lib/auth";

// Гость без токена: настоящий useMe выключен, сеть не нужна.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

function renderGuest() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <Account />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  useAuthStore.setState({
    isAuthorized: false,
    token: null,
    hasHydrated: true,
    sessionEndedReason: null,
  });
  useAuthModalStore.setState({
    isOpen: false,
    title: "Авторизация",
    next: null,
    onSignIn: null,
  });
});

describe("AccountProfile — гость", () => {
  it("собственной формы входа на странице нет", async () => {
    renderGuest();

    expect(
      await screen.findByRole("button", {
        name: "Войти или зарегистрироваться",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Вход" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Забыли пароль?" })).toBeNull();
  });

  it("кнопка открывает модалку — форму страница не дублирует", async () => {
    const user = userEvent.setup();
    renderGuest();

    await user.click(
      await screen.findByRole("button", {
        name: "Войти или зарегистрироваться",
      }),
    );

    expect(useAuthModalStore.getState().isOpen).toBe(true);
  });
});
