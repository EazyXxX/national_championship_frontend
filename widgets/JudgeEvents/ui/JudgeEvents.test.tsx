import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import JudgeEvents from "./JudgeEvents";
import { ApiError, apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import { useAuthStore } from "@/shared/lib/auth";

// Подменяется только транспорт: хуки, выбор боя и openFightDesk — настоящие.
const { push, showNavigationVeil } = vi.hoisted(() => ({
  push: vi.fn(),
  showNavigationVeil: vi.fn(),
}));

vi.mock("@/shared/api/http", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/api/http")>();
  return { ...actual, apiFetch: vi.fn() };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push,
    replace: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
}));

// Шторка перехода — DOM-оверлей вне React: фиксируем только сам вызов.
vi.mock("@/shared/ui/navigation-veil", () => ({ showNavigationVeil }));

const apiFetchMock = vi.mocked(apiFetch);

const ME = { id: "u1", email: "judge@example.com", isJudge: true };
const EVENT = {
  id: "e1",
  title: "Кубок",
  date: "2026-10-01",
  location: "Ростов",
  isOver: false,
  cancelledAt: null,
};
const MAT = { id: "m1", name: "Ковёр 1", number: 1, judges: [] };

function fight(id: string, status = "SCHEDULED") {
  return {
    id,
    status,
    scheduledTime: "2026-10-01T10:00:00Z",
    isBye: false,
    round: 1,
    position: 1,
    participant1: { id: "p1", firstName: "Иван", lastName: "Иванов" },
    participant2: { id: "p2", firstName: "Пётр", lastName: "Петров" },
    mat: { id: "m1", name: "Ковёр 1" },
  };
}

/** Заглушка транспорта: настоящие api-функции ходят сюда за данными. */
function stubApi(
  options: { me?: unknown; fights?: unknown[]; failFights?: boolean } = {},
) {
  apiFetchMock.mockImplementation(async (path: string) => {
    if (path === endpoints.auth.me) return options.me ?? ME;
    // Бэкенд отдаёт назначения судьи, а не сами события.
    if (path === endpoints.judges.myEvents) return [{ id: "a1", event: EVENT }];
    if (path === endpoints.mats.myByEvent("e1")) return [MAT];
    if (path === endpoints.fights.byEvent("e1")) {
      if (options.failFights) {
        throw new ApiError("Нет соединения с сервером.", 0);
      }
      return options.fights ?? [fight("f-next")];
    }
    throw new ApiError(`Нет заглушки для ${path}`, 404);
  });
}

function renderWidget() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <JudgeEvents />
    </QueryClientProvider>,
  );
}

async function clickRow(options?: { ctrlKey?: boolean }) {
  const user = userEvent.setup();
  renderWidget();
  const row = await screen.findByRole("link", { name: /Кубок/ });

  if (options?.ctrlKey) {
    await user.keyboard("{Control>}");
    await user.click(row);
    await user.keyboard("{/Control}");
    return;
  }
  await user.click(row);
}

beforeAll(() => {
  // jsdom без matchMedia: openFightDesk спрашивает ширину вьюпорта.
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    isAuthorized: true,
    token: "jwt-token",
    hasHydrated: true,
    sessionEndedReason: null,
  });
  stubApi();
});

describe("JudgeEvents — тап по событию", () => {
  it("открывает бой напрямую, минуя список ковров", async () => {
    stubApi({ fights: [fight("f-done", "COMPLETED"), fight("f-next")] });

    await clickRow();

    // URL боя строит настоящий openFightDesk.
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/admin/e1/fights/f-next"),
    );
    expect(showNavigationVeil).toHaveBeenCalledWith({ lockScroll: true });
  });

  it("Ctrl-клик остаётся обычной ссылкой на ковры", async () => {
    await clickRow({ ctrlKey: true });

    expect(screen.getByRole("link", { name: /Кубок/ })).toHaveAttribute(
      "href",
      "/admin/e1/mats",
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("без судимых боёв показывает список ковров", async () => {
    stubApi({ fights: [fight("f-done", "COMPLETED")] });

    await clickRow();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/e1/mats"));
  });

  it("сбой запроса боёв уводит на список ковров", async () => {
    stubApi({ failFights: true });

    await clickRow();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/e1/mats"));
  });

  it("не-судью уводит на главную", async () => {
    stubApi({ me: { id: "u1", email: "user@example.com", isJudge: false } });
    renderWidget();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/"));
  });
});
