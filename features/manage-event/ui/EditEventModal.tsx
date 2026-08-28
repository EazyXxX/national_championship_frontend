"use client";

import { useState, useRef, useEffect } from "react";
import { Modal } from "@/shared/ui/modal";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { Upload, X, ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { Loader } from "@/shared/ui/loader";
import { DateTimePicker } from "@/shared/ui/date-time-picker";
import { normalizeMediaUrl } from "@/shared/config/api";
import { ApiError } from "@/shared/api/http";
import {
  listEventImages,
  updateEvent,
  uploadEventImage,
  removeEventImage,
  type EventImageDto,
} from "@/entities/event";

function toStoredImagePath(url: string): string {
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname.startsWith("/uploads/")) return parsed.pathname;
  } catch {
    // already a relative path
  }
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

type ImageFile = {
  id?: string;
  file?: File;
  url: string;
  name: string;
  size: number;
  hasError?: boolean;
  errorMessage?: string;
};

type EditEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  eventId: string;
  eventName: string;
  initialData: {
    title: string;
    description: string;
    date: string;
    location: string;
    imageUrl: string;
    imageUrls?: string[];
  };
  onSuccess?: () => void;
};

export const EditEventModal = ({
  isOpen,
  onClose,
  eventId,
  eventName,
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

  const [selectedFiles, setSelectedFiles] = useState<ImageFile[]>([]);
  const [initialImageIds, setInitialImageIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingGallery, setIsLoadingGallery] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    setFormData({
      title: initialData.title,
      date: initialData.date ? new Date(initialData.date) : undefined,
      location: initialData.location,
      description: initialData.description,
    });
    setCurrentImageIndex(0);

    let cancelled = false;

    const loadGallery = async () => {
      setIsLoadingGallery(true);
      try {
        const images = await listEventImages(eventId);
        if (cancelled) return;

        const mapped: ImageFile[] = images.map(
          (img: EventImageDto, idx: number) => ({
            id: img.id,
            url: normalizeMediaUrl(img.imageUrl) || img.imageUrl,
            name: `image${idx + 1}`,
            size: 0,
            hasError: false,
          }),
        );
        setSelectedFiles(mapped);
        setInitialImageIds(mapped.map((m) => m.id!).filter(Boolean));
      } catch (error) {
        if (cancelled) return;
        console.error("Error loading event images:", error);
        // Fallback to initialData URLs without ids
        const urls = [initialData.imageUrl, ...(initialData.imageUrls || [])]
          .map((url) => normalizeMediaUrl(url))
          .filter((url): url is string => Boolean(url));
        const uniqueUrls = Array.from(new Set(urls));
        setSelectedFiles(
          uniqueUrls.map((url, idx) => ({
            url,
            name: `image${idx + 1}`,
            size: 0,
            hasError: false,
          })),
        );
        setInitialImageIds([]);
      } finally {
        if (!cancelled) setIsLoadingGallery(false);
      }
    };

    void loadGallery();

    return () => {
      cancelled = true;
    };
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (selectedFiles.length + files.length > 5) {
      toast.error("Максимальное количество изображений: 5");
      return;
    }
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        toast.error(`Файл "${file.name}" не является изображением`);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`Файл "${file.name}" превышает 5MB`);
        return;
      }
    }

    const newImageFiles: ImageFile[] = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
      name: file.name,
      size: file.size,
    }));
    setSelectedFiles((prev) => [...prev, ...newImageFiles]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveImage = (index: number) => {
    setSelectedFiles((prev) => {
      const removed = prev[index];
      if (removed?.file) URL.revokeObjectURL(removed.url);
      return prev.filter((_, i) => i !== index);
    });
    if (currentImageIndex >= selectedFiles.length - 1) {
      setCurrentImageIndex(Math.max(0, selectedFiles.length - 2));
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };
  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      return;
    }
    setSelectedFiles((prev) => {
      const newFiles = [...prev];
      const draggedFile = newFiles[draggedIndex];
      newFiles.splice(draggedIndex, 1);
      newFiles.splice(dropIndex, 0, draggedFile);
      const newIdx = newFiles.findIndex((f) => f.url === draggedFile.url);
      setCurrentImageIndex(newIdx);
      return newFiles;
    });
    setDraggedIndex(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.date) {
      toast.error("Пожалуйста, выберите дату события");
      return;
    }

    setIsSubmitting(true);
    try {
      await updateEvent(eventId, {
        title: formData.title,
        description: formData.description || null,
        date: formData.date.toISOString(),
        location: formData.location,
      });

      const remainingIds = new Set(
        selectedFiles.filter((f) => f.id).map((f) => f.id!),
      );
      const removedIds = initialImageIds.filter((id) => !remainingIds.has(id));
      for (const imageId of removedIds) {
        await removeEventImage(eventId, imageId);
      }

      const newFiles = selectedFiles.filter((f) => f.file && !f.hasError);
      const uploaded: EventImageDto[] = [];
      for (const imageFile of newFiles) {
        const result = await uploadEventImage(eventId, imageFile.file!);
        uploaded.push(result);
      }

      // Build final gallery order for cover: remaining existing (in UI order) + newly uploaded
      const remainingExisting = selectedFiles.filter((f) => f.id && remainingIds.has(f.id));
      const firstCoverUrl =
        remainingExisting[0]?.url ||
        uploaded[0]?.imageUrl ||
        null;

      const galleryChanged =
        removedIds.length > 0 || uploaded.length > 0 || selectedFiles.length !== initialImageIds.length;

      if (galleryChanged) {
        await updateEvent(eventId, {
          imageUrl: firstCoverUrl ? toStoredImagePath(firstCoverUrl) : null,
        });
      }

      onClose();
      onSuccess?.();
      toast.success("Событие обновлено!");
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Ошибка при обновлении события";
      toast.error(message);
      console.error("Error updating event:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) =>
      prev === selectedFiles.length - 1 ? 0 : prev + 1,
    );
  };
  const prevImage = () => {
    setCurrentImageIndex((prev) =>
      prev === 0 ? selectedFiles.length - 1 : prev - 1,
    );
  };

  const busy = isSubmitting || isLoadingGallery;

  return (
    <Modal
      open={isOpen}
      onOpenChange={onClose}
      title={`Редактировать событие ${eventName}`}
      contentClassName="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col"
      headerClassName="flex-shrink-0"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button
            className="dark:text-black"
            type="submit"
            disabled={busy}
            onClick={handleSubmit}
          >
            {isSubmitting ? "Сохранение..." : "Сохранить"}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto flex-1 pr-2">
        <div className="space-y-2">
          <Label htmlFor="title">Название</Label>
          <Input
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Дата</Label>
          <DateTimePicker
            date={formData.date}
            onSelect={(date) => setFormData({ ...formData, date: date })}
            placeholder="Выберите дату и время события"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location">Место проведения</Label>
          <Input
            id="location"
            name="location"
            value={formData.location}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Изображения события (до 5)</Label>
          <input
            type="file"
            accept="image/*"
            multiple
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
          {isLoadingGallery ? (
            <div className="flex justify-center py-8">
              <Loader size="sm" label="Загрузка изображений..." />
            </div>
          ) : selectedFiles.length === 0 ? (
            <div
              className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center cursor-pointer hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Нажмите для выбора изображений
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                JPG, PNG до 5MB (максимум 5 файлов)
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <div className="relative h-48 w-full rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
                  {selectedFiles[currentImageIndex] && (
                    <img
                      key={selectedFiles[currentImageIndex].url}
                      src={selectedFiles[currentImageIndex].url}
                      alt={selectedFiles[currentImageIndex].name}
                      className="w-full h-full object-cover"
                      onError={() => {
                        if (!isOpen || isSubmitting) return;
                        setSelectedFiles((prev) => {
                          const current = prev[currentImageIndex];
                          if (!current || current.hasError) return prev;
                          return prev.map((file, index) =>
                            index === currentImageIndex
                              ? {
                                  ...file,
                                  hasError: true,
                                  errorMessage: "Ошибка загрузки изображения",
                                }
                              : file,
                          );
                        });
                      }}
                    />
                  )}
                  {selectedFiles[currentImageIndex]?.hasError && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <span className="text-white text-sm font-medium">
                        {selectedFiles[currentImageIndex].errorMessage ||
                          "Ошибка загрузки изображения"}
                      </span>
                    </div>
                  )}
                  {selectedFiles.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={prevImage}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1 transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={nextImage}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1 transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
                {selectedFiles.length > 1 && (
                  <div className="flex justify-center mt-2 space-x-1">
                    {selectedFiles.map((_, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => setCurrentImageIndex(index)}
                        className={`w-2 h-2 rounded-full transition-colors ${
                          index === currentImageIndex
                            ? "bg-blue-500"
                            : "bg-gray-300 dark:bg-gray-600"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                {selectedFiles.map((imageFile, index) => (
                  <div
                    key={imageFile.id ?? `${imageFile.url}-${index}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, index)}
                    className={`flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-move transition-all ${
                      draggedIndex === index ? "opacity-50 scale-95" : ""
                    } ${
                      draggedIndex !== null && draggedIndex !== index
                        ? "hover:bg-gray-100 dark:hover:bg-gray-700"
                        : ""
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <GripVertical className="w-4 h-4 text-gray-400" />
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded flex items-center justify-center">
                        <Upload className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {imageFile.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {imageFile.size
                            ? (imageFile.size / 1024 / 1024).toFixed(2) + " MB"
                            : ""}
                        </p>
                        {imageFile.hasError && (
                          <p className="text-xs text-red-500">
                            {imageFile.errorMessage ||
                              "Ошибка загрузки изображения"}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveImage(index)}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
              {selectedFiles.length < 5 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  className="w-full"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Добавить еще изображения ({selectedFiles.length}/5)
                </Button>
              )}
            </div>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Описание</Label>
          <Textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={4}
          />
        </div>
      </form>
    </Modal>
  );
};
