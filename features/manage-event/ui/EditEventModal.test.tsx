import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  removeEventImage,
  updateEvent,
  uploadEventImage,
  type EventDto,
} from "@/entities/event";
import { EditEventModal } from "./EditEventModal";

// Транспорт событий подменяется целиком: тест проверяет цикл сохранения
// (сколько запросов и в каком порядке уходит на один submit), а не сеть.
vi.mock("@/entities/event", () => ({
  updateEvent: vi.fn(),
  uploadEventImage: vi.fn(),
  removeEventImage: vi.fn(),
  sameMedia: (a: string, b: string) => a === b,
}));

const notify = { error: vi.fn(), success: vi.fn(), info: vi.fn() };
vi.mock("@/shared/ui/notify", () => ({
  notify: {
    error: (message: string) => notify.error(message),
    success: (message: string) => notify.success(message),
    info: (message: string) => notify.info(message),
  },
}));

const updateEventMock = vi.mocked(updateEvent);
const uploadEventImageMock = vi.mocked(uploadEventImage);
const removeEventImageMock = vi.mocked(removeEventImage);

const eventImage = (id: string, url: string) => ({
  id,
  imageUrl: url,
  eventId: "e1",
});

const EXISTING = "https://cdn.example.com/a.webp";

type ModalInitialData = React.ComponentProps<
  typeof EditEventModal
>["initialData"];

function initialData(overrides: Partial<ModalInitialData> = {}) {
  return {
    title: "Кубок",
    description: "Описание",
    date: "2026-10-01T10:00",
    location: "Ростов",
    imageUrl: EXISTING,
    imageUrls: [EXISTING],
    images: [eventImage("img1", EXISTING)],
    ...overrides,
  };
}

function imageFile(name: string) {
  return new File(["image"], name, { type: "image/webp" });
}

function renderModal(
  props: {
    initialData?: ModalInitialData;
    onSuccess?: (updated?: EventDto) => void;
  } = {},
) {
  const onClose = vi.fn();
  const onSuccess = props.onSuccess ?? vi.fn();
  const view = render(
    <EditEventModal
      isOpen
      onClose={onClose}
      eventId="e1"
      initialData={props.initialData ?? initialData()}
      onSuccess={onSuccess}
    />,
  );
  return { ...view, onClose, onSuccess };
}

/**
 * Выбор файлов в скрытом input пикера. Ищем по документу: содержимое Radix
 * Dialog рендерится порталом в body, а не внутрь контейнера `render`.
 */
function pickFiles(files: File[]) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  fireEvent.change(input, { target: { files } });
}

function removeImage(index = 1) {
  return screen.getByRole("button", {
    name: `Удалить изображение ${index}`,
  });
}

async function submit(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Сохранить" }));
}

beforeEach(() => {
  updateEventMock.mockReset();
  uploadEventImageMock.mockReset();
  removeEventImageMock.mockReset();
  notify.success.mockClear();
  notify.error.mockClear();
  updateEventMock.mockResolvedValue({ id: "e1" } as EventDto);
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
  // jsdom не умеет blob-URL — превью новых файлов подменяем.
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

describe("EditEventModal — одно сохранение = один цикл запросов", () => {
  it("два новых изображения: две загрузки и один PATCH, без повторных запросов", async () => {
    const user = userEvent.setup();
    uploadEventImageMock
      .mockResolvedValueOnce(
        eventImage("img2", "https://cdn.example.com/b.webp"),
      )
      .mockResolvedValueOnce(
        eventImage("img3", "https://cdn.example.com/c.webp"),
      );
    const updated = { id: "e1", title: "Кубок 2026" } as EventDto;
    updateEventMock.mockResolvedValue(updated);
    const { onClose, onSuccess } = renderModal();

    pickFiles([imageFile("b.webp"), imageFile("c.webp")]);
    await user.type(screen.getByLabelText(/Название/), " 2026");
    await submit(user);

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(uploadEventImageMock).toHaveBeenCalledTimes(2);
    expect(removeEventImageMock).not.toHaveBeenCalled();
    // Один терминальный PATCH: обложка остаётся первой картинкой галереи.
    expect(updateEventMock).toHaveBeenCalledTimes(1);
    expect(updateEventMock.mock.calls[0][1]).toMatchObject({
      title: "Кубок 2026",
      imageUrl: EXISTING,
    });
    // Кэш и экран обновляются результатом этого же запроса — второго не нужно.
    expect(onSuccess).toHaveBeenCalledWith(updated);
    expect(notify.success).toHaveBeenCalledTimes(1);
  });

  it("замена изображения: старое удаляется один раз, новое загружается один раз", async () => {
    const user = userEvent.setup();
    uploadEventImageMock.mockResolvedValueOnce(
      eventImage("img2", "https://cdn.example.com/b.webp"),
    );
    removeEventImageMock.mockResolvedValue(undefined);
    const { onSuccess } = renderModal();

    await user.click(removeImage(1));
    pickFiles([imageFile("b.webp")]);
    await submit(user);

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(removeEventImageMock).toHaveBeenCalledTimes(1);
    expect(removeEventImageMock).toHaveBeenCalledWith("e1", "img1");
    expect(uploadEventImageMock).toHaveBeenCalledTimes(1);
    expect(updateEventMock).toHaveBeenCalledTimes(1);
    expect(updateEventMock.mock.calls[0][1]).toMatchObject({
      imageUrl: "https://cdn.example.com/b.webp",
    });
  });

  it("удаление изображения: одна картинка снимается, галерея становится пустой", async () => {
    const user = userEvent.setup();
    removeEventImageMock.mockResolvedValue(undefined);
    const { onSuccess } = renderModal();

    await user.click(removeImage(1));
    await submit(user);

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(removeEventImageMock).toHaveBeenCalledTimes(1);
    expect(uploadEventImageMock).not.toHaveBeenCalled();
    expect(updateEventMock).toHaveBeenCalledTimes(1);
    expect(updateEventMock.mock.calls[0][1]).toMatchObject({ imageUrl: null });
  });

  it("изменение только текстовых полей не трогает изображения", async () => {
    const user = userEvent.setup();
    const { onSuccess } = renderModal();

    await user.type(screen.getByLabelText(/Место проведения/), " Дон");
    await submit(user);

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(uploadEventImageMock).not.toHaveBeenCalled();
    expect(removeEventImageMock).not.toHaveBeenCalled();
    expect(updateEventMock).toHaveBeenCalledTimes(1);
    expect(updateEventMock.mock.calls[0][1]).not.toHaveProperty("imageUrl");
  });

  it("без изменений запрос не уходит, а ошибка сохранения оставляет форму открытой", async () => {
    const user = userEvent.setup();
    const { onClose, onSuccess } = renderModal();

    await submit(user);
    expect(updateEventMock).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();

    updateEventMock.mockRejectedValue(new Error("boom"));
    await user.type(screen.getByLabelText(/Название/), " 2026");
    await submit(user);

    await waitFor(() => expect(updateEventMock).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(notify.success).not.toHaveBeenCalled();
    // Форма не сброшена: пользователь может повторить сохранение.
    expect(screen.getByLabelText(/Название/)).toHaveValue("Кубок 2026");
  });

  it("обновление данных события не сбрасывает открытую форму", async () => {
    const user = userEvent.setup();
    const { rerender } = renderModal();
    const title = screen.getByLabelText(/Название/);

    await user.type(title, " 2026");
    expect(title).toHaveValue("Кубок 2026");

    // Родитель перечитал событие (сервер отдал новый imageUrl и updatedAt) и
    // перерисовал модалку с новыми пропсами — ввод пользователя должен уцелеть.
    rerender(
      <EditEventModal
        isOpen
        onClose={vi.fn()}
        eventId="e1"
        initialData={initialData({
          title: "Кубок (с сервера)",
          imageUrl: "https://cdn.example.com/z.webp",
          imageUrls: ["https://cdn.example.com/z.webp"],
        })}
      />,
    );

    expect(screen.getByLabelText(/Название/)).toHaveValue("Кубок 2026");
  });
});
