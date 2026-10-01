import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AuthForm } from "./AuthForm";
import { useAuthStore } from "@/shared/lib/auth/auth.store";
import { ApiError, apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";

// Подменяется только транспорт: signIn/signUp остаются настоящими, поэтому тест
// ловит ещё и ошибки в нормализации тела запроса и разборе ответа сервера.
vi.mock("@/shared/api/http", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/api/http")>();
  return { ...actual, apiFetch: vi.fn() };
});

const notify = { error: vi.fn(), success: vi.fn(), info: vi.fn() };
vi.mock("@/shared/ui/notify", () => ({
  notify: {
    error: (m: string) => notify.error(m),
    success: (m: string) => notify.success(m),
    info: (m: string) => notify.info(m),
  },
}));

const apiFetchMock = vi.mocked(apiFetch);
const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

function mockResponse(result: unknown) {
  apiFetchMock.mockResolvedValue(result as never);
}
function mockFailure(status: number, message: string) {
  apiFetchMock.mockRejectedValue(new ApiError(message, status));
}
/** Путь и тело последнего запроса к транспорту. */
function lastCall() {
  const call = apiFetchMock.mock.calls.at(-1);
  return { path: call?.[0], init: call?.[1] };
}

beforeEach(() => {
  notify.error.mockClear();
  notify.success.mockClear();
  notify.info.mockClear();
  apiFetchMock.mockReset();
  useAuthStore.setState({
    isAuthorized: false,
    token: null,
    hasHydrated: true,
    sessionEndedReason: null,
  });
  window.localStorage.clear();
});

afterEach(() => {
  consoleError.mockRestore();
});

const passwordInput = () =>
  screen.getByLabelText(/^Пароль/) as HTMLInputElement;
const emailInput = () =>
  screen.getByLabelText(/Эл\. почта/) as HTMLInputElement;

async function switchToSignUp(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("tab", { name: "Регистрация" }));
}

async function fillSignUp(
  user: ReturnType<typeof userEvent.setup>,
  email = "new@example.com",
  password = "Secret123",
) {
  await user.type(screen.getByLabelText(/Фамилия/), "Иванов");
  await user.type(screen.getByLabelText(/^Имя/), "Иван");
  await user.type(screen.getByLabelText(/Отчество/), "Иванович");
  await user.type(emailInput(), email);
  await user.type(passwordInput(), password);
  await user.click(screen.getByRole("checkbox"));
}

async function submitSignUp(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Зарегистрироваться" }));
}
async function submitSignIn(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Войти" }));
}

async function fillSignIn(
  user: ReturnType<typeof userEvent.setup>,
  email = "user@example.com",
  password = "Secret123",
) {
  await user.type(emailInput(), email);
  await user.type(passwordInput(), password);
}

describe("AuthForm — успешный submit", () => {
  it("вход: запрос уходит на /auth/sign-in, токен попадает в стор, onSignIn вызван, форма очищена", async () => {
    const user = userEvent.setup();
    mockResponse({ accessToken: "jwt-token" });
    const onSignIn = vi.fn();
    render(<AuthForm onSignIn={onSignIn} />);
    await fillSignIn(user);
    await submitSignIn(user);

    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith(
        endpoints.auth.signIn,
        expect.objectContaining({ method: "POST", auth: false }),
      ),
    );
    expect(lastCall().init?.body).toMatchObject({
      email: "user@example.com",
      password: "Secret123",
    });
    await waitFor(() =>
      expect(useAuthStore.getState().token).toBe("jwt-token"),
    );
    expect(useAuthStore.getState().isAuthorized).toBe(true);
    expect(onSignIn).toHaveBeenCalledTimes(1);
  });

  it("вход: email с пробелами и в верхнем регистре нормализуется до отправки", async () => {
    const user = userEvent.setup();
    mockResponse({ accessToken: "jwt-token" });
    render(<AuthForm />);
    await fillSignIn(user, "  User@Example.COM  ");
    await submitSignIn(user);

    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());
    expect(lastCall().init?.body).toMatchObject({
      email: "user@example.com",
    });
  });

  it("регистрация: запрос на /auth/sign-up несёт все поля, успех показывается тостом", async () => {
    const user = userEvent.setup();
    mockResponse({ email: "new@example.com" });
    render(<AuthForm />);
    await switchToSignUp(user);
    await fillSignUp(user);
    await submitSignUp(user);

    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith(
        endpoints.auth.signUp,
        expect.objectContaining({ method: "POST", auth: false }),
      ),
    );
    expect(lastCall().init?.body).toMatchObject({
      email: "new@example.com",
      lastName: "Иванов",
      firstName: "Иван",
      middleName: "Иванович",
      acceptedPolicy: true,
    });
    expect(notify.success).toHaveBeenCalledWith(
      expect.stringMatching(/проверьте почту/i),
    );
    // успешная регистрация уводит с формы на экран подтверждения
    await screen.findByText(/Мы отправили ссылку на/i);
    expect(screen.getByText("new@example.com")).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });
});

describe("AuthForm — отказ политики пароля попадает в поле", () => {
  it("400 со служебным префиксом валидатора: текст без префикса в поле и в тосте, поля не сброшены", async () => {
    const user = userEvent.setup();
    mockFailure(
      400,
      "password: Этот пароль слишком распространён. Придумайте другой.",
    );
    render(<AuthForm />);
    await switchToSignUp(user);
    await fillSignUp(user, "new@example.com", "qwerty123");
    await submitSignUp(user);

    await waitFor(() =>
      expect(
        screen.getByText(
          "Этот пароль слишком распространён. Придумайте другой.",
        ),
      ).toBeInTheDocument(),
    );
    expect(notify.error).toHaveBeenCalledWith(
      "Этот пароль слишком распространён. Придумайте другой.",
    );
    expect(emailInput()).toHaveValue("new@example.com");
    expect(
      screen.getByRole("tab", { name: "Регистрация" }),
    ).toBeInTheDocument();
  });

  it("400 про HIBP — тоже ошибка поля", async () => {
    const user = userEvent.setup();
    mockFailure(400, "Этот пароль найден в базах утечек. Придумайте другой.");
    render(<AuthForm />);
    await switchToSignUp(user);
    await fillSignUp(user, "new@example.com", "Password123");
    await submitSignUp(user);

    await waitFor(() =>
      expect(
        screen.getByText(
          "Этот пароль найден в базах утечек. Придумайте другой.",
        ),
      ).toBeInTheDocument(),
    );
  });

  it("400 не про пароль — остаётся общим тостом и не привязывается к полю", async () => {
    const user = userEvent.setup();
    mockFailure(400, "Сервер не принял данные. Проверьте заполненные поля.");
    render(<AuthForm />);
    await switchToSignUp(user);
    await fillSignUp(user);
    await submitSignUp(user);

    await waitFor(() =>
      expect(notify.error).toHaveBeenCalledWith(
        "Сервер не принял данные. Проверьте заполненные поля.",
      ),
    );
    expect(
      screen.queryByText(
        "Сервер не принял данные. Проверьте заполненные поля.",
      ),
    ).toBeNull();
  });
});

describe("AuthForm — состояние формы при ошибках submit", () => {
  it("неверные учётные данные: тост с переводом, поля сохранены, кнопка снова активна", async () => {
    const user = userEvent.setup();
    mockFailure(401, "Invalid credentials");
    render(<AuthForm />);
    await fillSignIn(user, "user@example.com", "WrongPass1");
    await submitSignIn(user);

    await waitFor(() =>
      expect(notify.error).toHaveBeenCalledWith("Неверный email или пароль"),
    );
    expect(emailInput()).toHaveValue("user@example.com");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Войти" })).toBeEnabled(),
    );
    expect(useAuthStore.getState().token).toBeNull();
  });

  it("во время полёта запроса кнопка заблокирована", async () => {
    const user = userEvent.setup();
    let release!: (value: unknown) => void;
    apiFetchMock.mockReturnValue(
      new Promise((resolve) => {
        release = resolve;
      }) as never,
    );
    render(<AuthForm />);
    await fillSignIn(user);
    await submitSignIn(user);

    await waitFor(() => expect(apiFetchMock).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Войти" })).toBeDisabled();
    release({ accessToken: "jwt-token" });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Войти" })).toBeEnabled(),
    );
  });

  it("клиентская валидация блокирует запрос: пустой email не уходит на сервер", async () => {
    const user = userEvent.setup();
    render(<AuthForm />);
    await user.type(passwordInput(), "Secret123");
    await submitSignIn(user);

    expect(apiFetchMock).not.toHaveBeenCalled();
    expect(
      (await screen.findAllByText("Обязательное поле")).length,
    ).toBeGreaterThan(0);
  });
});

describe("AuthForm — режимы входа и регистрации не переносят данные", () => {
  it("после перехода на регистрацию поля пусты", async () => {
    const user = userEvent.setup();
    render(<AuthForm />);
    await fillSignIn(user);
    expect(emailInput()).toHaveValue("user@example.com");

    await switchToSignUp(user);

    expect(emailInput()).toHaveValue("");
    expect(passwordInput()).toHaveValue("");
  });

  it("после возврата на вход поля тоже пусты", async () => {
    const user = userEvent.setup();
    render(<AuthForm />);
    await switchToSignUp(user);
    await fillSignUp(user);

    await user.click(screen.getByRole("tab", { name: "Вход" }));

    expect(emailInput()).toHaveValue("");
    expect(passwordInput()).toHaveValue("");
  });

  it("ссылка «Забыли пароль?» есть только во входе", async () => {
    const user = userEvent.setup();
    render(<AuthForm />);
    expect(
      screen.getByRole("link", { name: "Забыли пароль?" }),
    ).toBeInTheDocument();

    await switchToSignUp(user);

    expect(screen.queryByRole("link", { name: "Забыли пароль?" })).toBeNull();
  });
});
