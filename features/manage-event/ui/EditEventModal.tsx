"use client";

import { useState, useEffect } from "react";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { notify } from "@/shared/ui/notify";
import { DateTimePicker } from "@/shared/ui/date-time-picker";
import { toBrowserMediaUrl } from "@/shared/config/api";
import { sameMedia } from "@/entities/event";
import { DEFAULT_IMAGE } from "@/shared/lib/media/imageUrl";
import { notifyApiError } from "@/shared/api/notifyError";
import {
  updateEvent,
  uploadEventImage,
  removeEventImage,
  type EventDto,
  type EventImageDto,
  type UpdateEventInput,
} from "@/entities/event";
import { EventImagePicker } from "./EventImagePicker";
import { type EventImageFile } from "../model/eventImageFile";

function toStoredImagePath(url: string): string {
  const trimmed = url.trim();
  // Абсолютные URL (Supabase Storage) хранятся в БД как есть; нормализуем
  // только относительные /uploads/... пути бэкенда.
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname.startsWith("/uploads/")) return parsed.pathname;
  } catch {
    // already a relative path
  }
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function galleryFromEvent(data: {
  imageUrl: string;
  imageUrls?: string[];
  images?: EventImageDto[];
}): EventImageFile[] {
  if (data.images && data.images.length > 0) {
    return data.images.map((image, index) => ({
      id: image.id,
      url: toBrowserMediaUrl(image.imageUrl) || image.imageUrl,
      name: `image${index + 1}`,
      size: 0,
    }));
  }

  const urls = (data.imageUrls?.length ? data.imageUrls : [data.imageUrl])
    .map((url) => toBrowserMediaUrl(url))
    .filter((url): url is string => Boolean(url));
  const real = urls.filter((url) => url !== DEFAULT_IMAGE);

  return (real.length > 0 ? real : urls).map((url, index) => ({
    url,
    name: `image${index + 1}`,
    size: 0,
  }));
}

function fileIdentity(file: EventImageFile): string {
  if (file.id) return `id:${file.id}`;
  if (file.file) return `file:${file.url}`;
  return `url:${toStoredImagePath(file.url)}`;
}

type EditBaseline = {
  title: string;
  location: string;
  description: string;
  dateMs: number | null;
  gallery: string[];
};

type EditEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  initialData: {
    title: string;
    description: string;
    date: string;
    location: string;
    imageUrl: string;
    imageUrls?: string[];
    images?: EventImageDto[];
  };
  /**
   * Вызывается один раз после успешного сохранения. Получает итоговое событие
   * из ответа PATCH: кэш детали уже обновлён ответом мутации, поэтому экрану не
   * нужно повторно запрашивать данные (см. refreshEventQueries в entities/event).
   */
  onSuccess?: (updated?: EventDto) => void | Promise<unknown>;
};

export const EditEventModal = ({
  isOpen,
  onClose,
  eventId,
  initialData,
  onSuccess,
}: EditEventModalProps) => {
  const [formData, setFormData] = useState<{
    title: string;
    date: Date | undefined;
    location: string;
    description: string;
  }>({
    title: initialData.title,
    date: initialData.date ? new Date(initialData.date) : undefined,
    location: initialData.location,
    description: initialData.description,
  });

  const [selectedFiles, setSelectedFiles] = useState<EventImageFile[]>([]);
  const [initialImageIds, setInitialImageIds] = useState<string[]>([]);
  const [initialImageFiles, setInitialImageFiles] = useState<EventImageFile[]>(
    [],
  );
  const [baseline, setBaseline] = useState<EditBaseline | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const nextForm = {
      title: initialData.title,
      date: initialData.date ? new Date(initialData.date) : undefined,
      location: initialData.location,
      description: initialData.description,
    };
    setFormData(nextForm);
    const files = galleryFromEvent(initialData);
    setSelectedFiles(files);
    setInitialImageFiles(files);
    setInitialImageIds(
      files.map((file) => file.id).filter((id): id is string => Boolean(id)),
    );
    setBaseline({
      title: nextForm.title.trim(),
      location: nextForm.location.trim(),
      description: nextForm.description,
      dateMs: nextForm.date?.getTime() ?? null,
      gallery: files.map(fileIdentity),
    });
    // Намеренно синхронизируем форму только при открытии/смене события:
    // добавление initialData в deps сбрасывало бы ввод пользователя на
    // каждом рендере родителя (initialData — новый объект).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, eventId]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const isDirty =
    baseline != null &&
    (formData.title.trim() !== baseline.title ||
      formData.location.trim() !== baseline.location ||
      formData.description !== baseline.description ||
      (formData.date?.getTime() ?? null) !== baseline.dateMs ||
      selectedFiles.map(fileIdentity).join("\0") !==
        baseline.gallery.join("\0"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirty) return;
    const title = formData.title.trim();
    if (!title) {
      notify.error("Укажите название события");
      return;
    }
    if (!formData.date) {
      notify.error("Пожалуйста, выберите дату события");
      return;
    }
    const location = formData.location.trim();
    if (!location) {
      notify.error("Укажите место проведения");
      return;
    }

    setIsSubmitting(true);
    try {
      // Удаляем только те старые картинки, которых больше НЕТ в списке —
      // совпадение по id или по фактическому URL (sameMedia нормализует
      // относительные/абсолютные формы одного файла). Идентичность по одной
      // лишь строковой форме ненадёжна: URL старой картинки может прийти в
      // другом виде (ISR-кэш, toBrowserMediaUrl), и её можно случайно стереть.
      const stillPresent = (initial: EventImageFile) =>
        selectedFiles.some(
          (f) =>
            (initial.id && f.id && initial.id === f.id) ||
            sameMedia(initial.url, f.url) ||
            (Boolean(initial.file) && initial.url === f.url),
        );
      const removedIds = initialImageIds.filter((id) => {
        const initial = initialImageFiles.find((f) => f.id === id);
        return !initial || !stillPresent(initial);
      });
      for (const imageId of removedIds) {
        await removeEventImage(eventId, imageId);
      }

      // Загружаем только новые файлы (blob-превью), не трогая существующие записи.
      const uploaded: EventImageDto[] = [];
      for (const imageFile of selectedFiles) {
        if (!imageFile.file || imageFile.hasError) continue;
        uploaded.push(await uploadEventImage(eventId, imageFile.file));
      }

      let uploadIdx = 0;
      const orderedPaths: string[] = [];
      for (const imageFile of selectedFiles) {
        if (imageFile.hasError) continue;
        if (imageFile.file) {
          const uploadedUrl = uploaded[uploadIdx++]?.imageUrl;
          if (uploadedUrl) orderedPaths.push(toStoredImagePath(uploadedUrl));
          continue;
        }
        if (imageFile.url && imageFile.url !== DEFAULT_IMAGE) {
          orderedPaths.push(toStoredImagePath(imageFile.url));
        }
      }

      const fieldsChanged = Boolean(
        baseline &&
        (title !== baseline.title ||
          location !== baseline.location ||
          (formData.description || "") !== baseline.description ||
          (formData.date.getTime() ?? null) !== baseline.dateMs),
      );
      const galleryChanged = Boolean(
        baseline &&
        selectedFiles.map(fileIdentity).join("\0") !==
          baseline.gallery.join("\0"),
      );

      const payload: UpdateEventInput = {};
      if (fieldsChanged) {
        payload.title = title;
        payload.description = formData.description || null;
        payload.date = formData.date.toISOString();
        payload.location = location;
      }
      if (galleryChanged) {
        payload.imageUrl = orderedPaths[0] ?? null;
      }

      // PATCH здесь один и он же терминальный: кэш (деталь события + списки)
      // обновляется ответом этой мутации, а не каждым шагом загрузки файлов.
      const updated =
        Object.keys(payload).length > 0
          ? await updateEvent(eventId, payload)
          : null;

      onClose();
      await onSuccess?.(updated ?? undefined);
      notify.success("Событие обновлено!");
    } catch (error) {
      notifyApiError(error, "Не удалось обновить событие");
      console.error("Error updating event:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const busy = isSubmitting;

  return (
    <Modal
      open={isOpen}
      onOpenChange={onClose}
      title="Редактировать событие"
      contentClassName="sm:max-w-[600px]"
      footer={
        <ModalActions
          confirmLabel="Сохранить"
          pending={busy}
          disabled={!isDirty}
          confirmType="submit"
          confirmForm="edit-event-form"
          onCancel={onClose}
        />
      }
    >
      <form
        id="edit-event-form"
        noValidate
        autoComplete="off"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div className="space-y-2">
          <Label htmlFor="title" required>
            Название
          </Label>
          <Input
            id="title"
            name="title"
            autoComplete="off"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date" required>
            Дата и время
          </Label>
          <DateTimePicker
            date={formData.date}
            onSelect={(date) => setFormData({ ...formData, date: date })}
            placeholder="Выберите дату события"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location" required>
            Место проведения
          </Label>
          <Input
            id="location"
            name="location"
            autoComplete="off"
            value={formData.location}
            onChange={handleChange}
            required
          />
        </div>
        <EventImagePicker
          files={selectedFiles}
          onChange={setSelectedFiles}
          disabled={busy}
          resetKey={`${eventId}-${isOpen}`}
          onPickError={notify.error}
        />
        <div className="space-y-2">
          <Label htmlFor="description">Описание</Label>
          <Textarea
            id="description"
            name="description"
            autoComplete="off"
            value={formData.description}
            onChange={handleChange}
            rows={4}
          />
        </div>
      </form>
    </Modal>
  );
};
