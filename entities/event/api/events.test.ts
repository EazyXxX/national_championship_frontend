import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiFetch } from "@/shared/api/http";
import { getQueryClient, queryKeys } from "@/shared/lib/query";
import {
  archiveEvent,
  deleteEvent,
  mapEvent,
  removeEventImage,
  updateEvent,
  uploadEventImage,
  type EventDto,
} from "./events";

// Подменяется только транспорт: остальная логика (mapEvent, refreshEventQueries)
// настоящая, поэтому тест ловит и лишние волны обновления кэша.
vi.mock("@/shared/api/http", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/api/http")>();
  return { ...actual, apiFetch: vi.fn() };
});

const apiFetchMock = vi.mocked(apiFetch);
const fetchMock = vi.fn();

/** Сырой ответ бэкенда: Nest `Event` с галереей (`images`) и `imageUrls`. */
function rawEvent(overrides: Partial<EventDto> = {}): EventDto {
  return {
    id: "e1",
    title: "Кубок",
    description: "Описание",
    date: "2026-10-01T10:00:00.000Z",
    location: "Ростов",
    imageUrl: "https://cdn.example.com/a.webp",
    imageUrls: ["https://cdn.example.com/a.webp"],
    images: [
      {
        id: "img1",
        imageUrl: "https://cdn.example.com/a.webp",
        eventId: "e1",
      },
    ],
    isOver: false,
    userId: "u1",
    createdAt: "2026-09-01T10:00:00.000Z",
    updatedAt: "2026-09-01T10:00:00.000Z",
    ...overrides,
  };
}

function imageDto(id: string, imageUrl: string) {
  return { id, imageUrl, eventId: "e1" };
}

/** Ревалидация ISR-страниц — единственный прямой `fetch` в этом модуле. */
const revalidateCalls = () => fetchMock.mock.calls.length;

beforeEach(() => {
  apiFetchMock.mockReset();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true } as Response);
  vi.stubGlobal("fetch", fetchMock);
  getQueryClient().clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("events api — один цикл обновления на одно логическое изменение", () => {
  it("шаги составного сохранения (загрузка и удаление картинки) не трогают кэш и ревалидацию", async () => {
    const client = getQueryClient();
    client.setQueryData(queryKeys.events.list(false), []);
    apiFetchMock.mockResolvedValue(
      imageDto("img2", "https://cdn.example.com/b.webp"),
    );

    await uploadEventImage(
      "e1",
      new File(["image"], "b.webp", { type: "image/webp" }),
    );
    await removeEventImage("e1", "img1");

    expect(apiFetchMock).toHaveBeenCalledTimes(2);
    expect(
      client.getQueryState(queryKeys.events.list(false))?.isInvalidated,
    ).toBe(false);
    expect(revalidateCalls()).toBe(0);
  });

  it("две новые картинки + PATCH дают одну ревалидацию и мгновенную деталь из ответа мутации", async () => {
    const client = getQueryClient();
    client.setQueryData(queryKeys.events.list(false), []);
    const patched = rawEvent({
      title: "  Кубок 2026  ",
      imageUrl: "https://cdn.example.com/c.webp",
      imageUrls: [
        "https://cdn.example.com/c.webp",
        "https://cdn.example.com/b.webp",
        "https://cdn.example.com/a.webp",
      ],
    });
    apiFetchMock
      .mockResolvedValueOnce(imageDto("img2", "https://cdn.example.com/b.webp"))
      .mockResolvedValueOnce(imageDto("img3", "https://cdn.example.com/c.webp"))
      .mockResolvedValueOnce(patched);

    // Один submit модалки: две загрузки файлов и один PATCH.
    await uploadEventImage(
      "e1",
      new File(["b"], "b.webp", { type: "image/webp" }),
    );
    await uploadEventImage(
      "e1",
      new File(["c"], "c.webp", { type: "image/webp" }),
    );
    await updateEvent("e1", { imageUrl: "https://cdn.example.com/c.webp" });

    expect(revalidateCalls()).toBe(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/revalidate",
      expect.objectContaining({ method: "POST" }),
    );
    // Деталь обновилась ответом PATCH — повторного GET для неё нет.
    expect(client.getQueryData(queryKeys.events.detail("e1"))).toEqual(
      mapEvent(patched),
    );
    expect(apiFetchMock).toHaveBeenCalledTimes(3);
    // Список каталога помечен устаревшим: активный перезапросится один раз.
    expect(
      client.getQueryState(queryKeys.events.list(false))?.isInvalidated,
    ).toBe(true);
  });

  it("удаление события инвалидирует и деталь — её больше нет", async () => {
    const client = getQueryClient();
    client.setQueryData(queryKeys.events.detail("e1"), rawEvent());
    apiFetchMock.mockResolvedValue(undefined);

    await deleteEvent("e1");

    expect(
      client.getQueryState(queryKeys.events.detail("e1"))?.isInvalidated,
    ).toBe(true);
    expect(revalidateCalls()).toBe(1);
  });

  it("архивация обновляет деталь ответом мутации и инвалидирует списки", async () => {
    const client = getQueryClient();
    client.setQueryData(queryKeys.events.list(false), [rawEvent()]);
    const archived = rawEvent({ archivedAt: "2026-09-30T10:00:00.000Z" });
    apiFetchMock.mockResolvedValue(archived);

    await archiveEvent("e1");

    expect(client.getQueryData(queryKeys.events.detail("e1"))).toEqual(
      mapEvent(archived),
    );
    expect(
      client.getQueryState(queryKeys.events.list(false))?.isInvalidated,
    ).toBe(true);
    expect(revalidateCalls()).toBe(1);
  });

  it("правка события не трогает кэш детали, но помечает оба списка", async () => {
    const client = getQueryClient();
    // Деталь чужого события правка затронуть не должна.
    client.setQueryData(queryKeys.events.detail("other"), rawEvent({ id: "other" }));
    client.setQueryData(queryKeys.events.list(false), [rawEvent()]);
    client.setQueryData(queryKeys.events.list(true), [rawEvent({ archivedAt: "x" })]);
    apiFetchMock.mockResolvedValue(rawEvent({ title: "Новое" }));

    await updateEvent("e1", { title: "Новое" });

    // listAll покрывает и активный список, и архив.
    expect(
      client.getQueryState(queryKeys.events.list(false))?.isInvalidated,
    ).toBe(true);
    expect(
      client.getQueryState(queryKeys.events.list(true))?.isInvalidated,
    ).toBe(true);
    expect(
      client.getQueryState(queryKeys.events.detail("other"))?.isInvalidated,
    ).toBe(false);
  });
});
