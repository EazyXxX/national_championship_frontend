"use client";

import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { FieldError } from "@/shared/ui/field-error";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Upload, X, ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { notify } from "@/shared/ui/notify";
import { DateTimePicker } from "@/shared/ui/date-time-picker";
import { ApiError } from "@/shared/api/http";
import { startOfTomorrow } from "date-fns";
import {
  createEvent,
  updateEvent,
  uploadEventImage,
} from "@/entities/event";
import {
  createEventSchema,
  type CreateEventFormValues,
} from "@/features/manage-event/model/schema";

type CreateEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

type ImageFile = {
  file: File;
  url: string;
  name: string;
  size: number;
  hasError?: boolean;
  errorMessage?: string;
};

export const CreateEventModal = ({
  isOpen,
  onClose,
  onSuccess,
}: CreateEventModalProps) => {
  const form = useForm<CreateEventFormValues>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      title: "",
      date: undefined,
      location: "",
      description: "",
    },
  });

  const [selectedFiles, setSelectedFiles] = useState<ImageFile[]>([]);
  const [imagesError, setImagesError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    form.reset(
      {
        title: "",
        date: undefined,
        location: "",
        description: "",
      },
      {
        keepErrors: false,
        keepDirty: false,
        keepTouched: false,
        keepIsSubmitted: false,
      },
    );
    setImagesError("");
    setSubmitError("");
    setSelectedFiles((prev) => {
      prev.forEach((f) => URL.revokeObjectURL(f.url));
      return [];
    });
    setCurrentImageIndex(0);
    setIsSubmitting(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (open) return;
    resetForm();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (selectedFiles.length + files.length > 5) {
      setImagesError("Максимальное количество изображений: 5");
      return;
    }

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setImagesError(`Файл «${file.name}» не является изображением`);
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setImagesError(`Файл «${file.name}» превышает 5MB`);
        return;
      }
    }

    setImagesError("");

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
      if (removed) URL.revokeObjectURL(removed.url);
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

  const handleSubmit = async (values: CreateEventFormValues) => {
    setSubmitError("");
    setIsSubmitting(true);

    try {
      const created = await createEvent({
        title: values.title,
        description: values.description || null,
        date: values.date.toISOString(),
        location: values.location,
      });

      const validFiles = selectedFiles.filter((f) => !f.hasError);
      const uploaded = [];
      for (const imageFile of validFiles) {
        const result = await uploadEventImage(created.id, imageFile.file);
        uploaded.push(result);
      }

      if (uploaded.length > 0) {
        await updateEvent(created.id, { imageUrl: uploaded[0].imageUrl });
      }

      resetForm();
      onClose();
      onSuccess?.();
      notify.success("Событие создано!");
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Ошибка при создании события";
      setSubmitError(message);
      console.error("Error creating event:", error);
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

  return (
    <Modal
      open={isOpen}
      onOpenChange={handleOpenChange}
      title="Создать новое событие"
      contentClassName="sm:max-w-[600px]"
      footer={
        <ModalActions
          confirmLabel="Создать"
          confirmPendingLabel="Создание..."
          pending={isSubmitting}
          confirmType="submit"
          confirmForm="create-event-form"
          onCancel={() => handleOpenChange(false)}
        />
      }
    >
      <Form {...form}>
      <form
        id="create-event-form"
        noValidate
        autoComplete="off"
        onSubmit={form.handleSubmit(handleSubmit)}
        className="flex flex-col gap-2.5"
      >
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <FormLabel required>Название</FormLabel>
              <FormControl>
                <Input {...field} autoComplete="off" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="date"
          render={({ field, fieldState }) => (
            <FormItem className="gap-1.5">
              <FormLabel required>Дата</FormLabel>
              <DateTimePicker
                date={field.value}
                onSelect={field.onChange}
                placeholder="Выберите дату и время события"
                minDate={startOfTomorrow()}
                error={!!fieldState.error}
              />
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="location"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <FormLabel required>Место проведения</FormLabel>
              <FormControl>
                <Input {...field} autoComplete="off" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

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

          {selectedFiles.length === 0 ? (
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

                  {selectedFiles[currentImageIndex].hasError && (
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
                    key={index}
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
                          {(imageFile.size / 1024 / 1024).toFixed(2)} MB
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
                  disabled={isSubmitting}
                  className="w-full"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Добавить еще изображения ({selectedFiles.length}/5)
                </Button>
              )}
            </div>
          )}
          <FieldError>{imagesError}</FieldError>
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <FormLabel>Описание</FormLabel>
              <FormControl>
                <Textarea {...field} autoComplete="off" rows={4} />
              </FormControl>
            </FormItem>
          )}
        />

        <FieldError>{submitError}</FieldError>
      </form>
      </Form>
    </Modal>
  );
};
