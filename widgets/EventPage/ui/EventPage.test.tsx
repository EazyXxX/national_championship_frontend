import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import EventPage from "./EventPage";
import { usePermissionsStore } from "@/entities/user";
import type { EventDto } from "@/entities/event";

// Роутер мокается целиком: тест проверяет, куда уходит пользователь после
// действий менеджера, а не саму навигацию.
const push = vi.fn();
const replace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace, back: vi.fn(), refresh: vi.fn() }),
  useParams: () => ({ id: "e1" }),
}));

const { refetchEvent, deleteEventMock, updateEventMock } = vi.hoisted(() => ({
  refetchEvent: vi.fn(),
  deleteEventMock: vi.fn(),
  updateEventMock: vi.fn(),
}));

// Транспорт и хуки событий подменяются: тест проверяет навигацию и число
// перечитываний, а не сеть. Чистые хелперы (статусы, галерея, бейдж) остаются
// настоящими.
vi.mock("@/entities/event", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/entities/event")>();
  return {
    ...actual,
    deleteEvent: deleteEventMock,
    updateEvent: updateEventMock,
    useEvent: () => ({
      data: {
        id: "e1",
        title: "Кубок",
        date: "2026-10-01",
        location: "Ростов",
        userId: "u1",
        isOver: false,
        archivedAt: null,
        cancelledAt: null,
        startedAt: null,
        canDelete: true,
        canEdit: true,
      } as EventDto,
      loading: false,
      error: null,
      refetch: refetchEvent,
    }),
    useMyEventRegistration: () => ({
      data: null,
      loading: false,
      error: null,
      refetch: vi.fn(async () => null),
    }),
    usePublicEventParticipantsCount: () => ({
      data: null,
      loading: false,
      error: null,
      refetch: vi.fn(async () => null),
    }),
    useEventParticipantSummaries: () => ({
      data: null,
      loading: false,
      error: null,
      refetch: vi.fn(async () => null),
    }),
  };
});

vi.mock("@/entities/user", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/entities/user")>();
  return {
    ...actual,
    useMe: () => ({
      me: { id: "u1" },
      loading: false,
      error: null,
      refetch: vi.fn(async () => null),
    }),
  };
});

// Barrel тянет форму авторизации целиком — странице нужны только два экспорта.
vi.mock("@/features/auth", () => ({
  accountHref: (path: string) => path,
  useAuthModalStore: () => ({ open: vi.fn() }),
}));

function renderPage() {
  return render(<EventPage />);
}

beforeEach(() => {
  push.mockClear();
  replace.mockClear();
  refetchEvent.mockClear();
  deleteEventMock.mockClear();
  updateEventMock.mockClear();
  deleteEventMock.mockResolvedValue(undefined);
  updateEventMock.mockResolvedValue({ id: "e1", title: "Кубок 2026" });
  // После удаления бэкенд отвечает 404 — refetch возвращает null.
  refetchEvent.mockResolvedValue(null);
  // Тулбар менеджера рендерится только авторизованному владельцу.
  usePermissionsStore.setState({ isAuth: true });
  window.matchMedia = ((query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

describe("EventPage — переход после правок менеджера", () => {
  it("после удаления уводит в каталог «/», а не в несуществующий /events", async () => {
    const user = userEvent.setup();
    renderPage();

    // Кнопка на тулбаре открывает подтверждение удаления (второй «Удалить» —
    // уже внутри диалога, поэтому ищем его в контексте role="dialog").
    await user.click(screen.getByRole("button", { name: "Удалить" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Удалить" }));

    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    // Каталог живёт на «/»: отдельного маршрута /events в приложении нет,
    // редирект на него падал в not-found.
    expect(push).toHaveBeenCalledWith("/");
    expect(push).not.toHaveBeenCalledWith("/events");
    expect(deleteEventMock).toHaveBeenCalledWith("e1");
    // Один логический цикл: деталь перечитана ровно один раз.
    expect(refetchEvent).toHaveBeenCalledTimes(1);
  });

  it("после правки карточки событие не перечитывается и пользователя никуда не уводит", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("button", { name: "Редактировать" }));
    await user.type(screen.getByLabelText(/Название/), " 2026");
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    await waitFor(() => expect(updateEventMock).toHaveBeenCalledTimes(1));
    // Итоговое событие приходит в onSuccess ответом PATCH и уже лежит в кэше
    // (refreshEventQueries) — повторный GET и переход не нужны.
    expect(refetchEvent).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});
