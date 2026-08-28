"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, GripVertical, Upload, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { EventGalleryStage } from "./EventGalleryStage";
import {
  EVENT_IMAGE_MAX_COUNT,
  validateEventImages,
  type EventImageFile,
} from "../model/eventImageFile";

type EventImagePickerProps = {
  files: EventImageFile[];
  onChange: (files: EventImageFile[]) => void;
  disabled?: boolean;
  resetKey?: string;
  onPickError: (message: string) => void;
};

export function EventImagePicker({
  files,
  onChange,
  disabled,
  resetKey,
  onPickError,
}: EventImagePickerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const current = files[currentIndex];

  useEffect(() => {
    setCurrentIndex(0);
    setDraggedIndex(null);
  }, [resetKey]);

  useEffect(() => {
    if (currentIndex > files.length - 1) {
      setCurrentIndex(Math.max(0, files.length - 1));
    }
  }, [currentIndex, files.length]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const next = Array.from(event.target.files || []);
    if (next.length === 0) return;
    const error = validateEventImages(files.length, next);
    if (error) {
      onPickError(error);
      return;
    }
    onChange([
      ...files,
      ...next.map((file) => ({
        file,
        url: URL.createObjectURL(file),
        name: file.name,
        size: file.size,
      })),
    ]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemove = (index: number) => {
    const removed = files[index];
    if (removed?.url.startsWith("blob:")) URL.revokeObjectURL(removed.url);
    onChange(files.filter((_, i) => i !== index));
  };

  const handleDrop = (event: React.DragEvent, dropIndex: number) => {
    event.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      return;
    }
    const next = [...files];
    const [dragged] = next.splice(draggedIndex, 1);
    next.splice(dropIndex, 0, dragged);
    onChange(next);
    setCurrentIndex(next.findIndex((file) => file.url === dragged.url));
    setDraggedIndex(null);
  };

  return (
    <div className="space-y-2">
      <Label>Изображения события (до {EVENT_IMAGE_MAX_COUNT})</Label>
      <input
        type="file"
        accept="image/*"
        multiple
        ref={fileInputRef}
        disabled={disabled}
        onChange={handleFileChange}
        className="hidden"
      />
      {files.length === 0 ? (
        <div
          className="cursor-pointer rounded-lg border-2 border-dashed border-gray-300 p-6 text-center transition-colors hover:border-gray-400 dark:border-gray-600 dark:hover:border-gray-500"
          onClick={() => {
            if (disabled) return;
            fileInputRef.current?.click();
          }}
        >
          <Upload className="mx-auto mb-2 h-8 w-8 text-gray-400" />
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Нажмите для выбора изображений
          </p>
          <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
            JPG, PNG, WebP до 5MB (максимум {EVENT_IMAGE_MAX_COUNT} файлов). Для
            чёткости — от 1600px по ширине.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {current ? (
            <div className="relative">
              <EventGalleryStage
                src={current.url}
                alt={current.name}
                hasError={current.hasError}
                errorMessage={current.errorMessage}
                onError={() => {
                  if (disabled || current.hasError) return;
                  onChange(
                    files.map((file, index) =>
                      index === currentIndex
                        ? {
                            ...file,
                            hasError: true,
                            errorMessage: "Ошибка загрузки изображения",
                          }
                        : file,
                    ),
                  );
                }}
              >
                {files.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentIndex((prev) =>
                          prev === 0 ? files.length - 1 : prev - 1,
                        )
                      }
                      className="absolute top-1/2 left-2 z-10 -translate-y-1/2 rounded-full bg-black/50 p-1 text-white transition-colors hover:bg-black/70"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentIndex((prev) =>
                          prev === files.length - 1 ? 0 : prev + 1,
                        )
                      }
                      className="absolute top-1/2 right-2 z-10 -translate-y-1/2 rounded-full bg-black/50 p-1 text-white transition-colors hover:bg-black/70"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                ) : null}
              </EventGalleryStage>
              {files.length > 1 ? (
                <div className="mt-2 flex justify-center space-x-1">
                  {files.map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setCurrentIndex(index)}
                      className={`h-2 w-2 rounded-full transition-colors ${
                        index === currentIndex
                          ? "bg-blue-500"
                          : "bg-gray-300 dark:bg-gray-600"
                      }`}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="space-y-2">
            {files.map((imageFile, index) => (
              <div
                key={imageFile.id ?? `${imageFile.url}-${index}`}
                draggable
                onDragStart={(event) => {
                  setDraggedIndex(index);
                  event.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                }}
                onDrop={(event) => handleDrop(event, index)}
                className={`flex cursor-move items-center justify-between rounded-lg bg-gray-50 p-3 transition-all dark:bg-gray-800 ${
                  draggedIndex === index ? "scale-95 opacity-50" : ""
                } ${
                  draggedIndex !== null && draggedIndex !== index
                    ? "hover:bg-gray-100 dark:hover:bg-gray-700"
                    : ""
                }`}
              >
                <div className="flex items-center space-x-3">
                  <GripVertical className="h-4 w-4 text-gray-400" />
                  <div className="flex h-10 w-10 items-center justify-center rounded bg-blue-100 dark:bg-blue-900">
                    <Upload className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      {imageFile.name}
                    </p>
                    {imageFile.size ? (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {(imageFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    ) : null}
                    {imageFile.hasError ? (
                      <p className="text-xs text-red-500">
                        {imageFile.errorMessage || "Ошибка загрузки изображения"}
                      </p>
                    ) : null}
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={() => handleRemove(index)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          {files.length < EVENT_IMAGE_MAX_COUNT ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              className="w-full"
            >
              <Upload className="mr-2 h-4 w-4" />
              Добавить еще изображения ({files.length}/{EVENT_IMAGE_MAX_COUNT})
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
