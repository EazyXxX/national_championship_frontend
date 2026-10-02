import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SessionEndedBanner } from "./SessionEndedBanner";
import { useAuthStore } from "@/shared/lib/auth";

// next/navigation мокается целиком: компонент использует usePathname,
// а полноценный роутер в jsdom не нужен.
let pathname: string | (() => string) = "/schedule";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => (typeof pathname === "function" ? pathname() : pathname),
}));

describe("SessionEndedBanner", () => {
  beforeEach(() => {
    pathname = "/schedule";
    useAuthStore.setState({
      isAuthorized: false,
      token: null,
      hasHydrated: true,
      sessionEndedReason: null,
    });
  });

  it("нет причины обрыва — баннер не рендерится (рядовой logout тих)", () => {
    render(<SessionEndedBanner />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("причина password-changed — текст про смену пароля", () => {
    useAuthStore.setState({ sessionEndedReason: "password-changed" });
    render(<SessionEndedBanner />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "Пароль изменён — сессия завершена. Войдите с новым паролем.",
    );
  });

  it("причина expired — общий текст истёкшей сессии", () => {
    useAuthStore.setState({ sessionEndedReason: "expired" });
    render(<SessionEndedBanner />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Сессия завершена. Войдите в аккаунт заново.",
    );
  });

  it("ссылки «Войти» в баннере нет — вход есть в шапке на всех экранах", () => {
    useAuthStore.setState({ sessionEndedReason: "password-changed" });
    render(<SessionEndedBanner />);

    expect(
      screen.queryByRole("button", { name: "Войти" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Скрыть уведомление" }),
    ).toBeInTheDocument();
  });

  it("на /account и /verify-email баннер скрыт — вход уже в процессе", () => {
    for (const route of ["/account", "/verify-email"]) {
      pathname = route;
      useAuthStore.setState({ sessionEndedReason: "password-changed" });
      const { unmount } = render(<SessionEndedBanner />);
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      unmount();
    }
  });

  it("крестик скрывает баннер, не трогая состояние стора", async () => {
    const user = userEvent.setup();
    useAuthStore.setState({ sessionEndedReason: "expired" });
    render(<SessionEndedBanner />);

    await user.click(
      screen.getByRole("button", { name: "Скрыть уведомление" }),
    );

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    // Причина в сторе остаётся: dismiss — локальное решение компонента
    expect(useAuthStore.getState().sessionEndedReason).toBe("expired");
  });

  it("повторный endSession после dismiss снова показывает баннер", async () => {
    const user = userEvent.setup();
    useAuthStore.setState({ sessionEndedReason: "expired" });
    render(<SessionEndedBanner />);

    await user.click(
      screen.getByRole("button", { name: "Скрыть уведомление" }),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    // Новый 401 (например, сброс пароля с другого устройства) — баннер возвращается
    act(() => {
      useAuthStore.setState({ sessionEndedReason: "password-changed" });
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Пароль изменён — сессия завершена. Войдите с новым паролем.",
    );
  });

  it("setToken (повторный вход) снимает причину без участия баннера", () => {
    useAuthStore.setState({ sessionEndedReason: "password-changed" });
    render(<SessionEndedBanner />);

    act(() => {
      useAuthStore.getState().setToken("fresh-token");
    });

    expect(useAuthStore.getState().sessionEndedReason).toBeNull();
    expect(useAuthStore.getState().isAuthorized).toBe(true);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
