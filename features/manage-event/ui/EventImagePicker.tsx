"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, GripVertical, Upload, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { cn } from "@/shared/lib/utils";
import { useSwipeGallery } from "@/shared/hooks/useSwipeGallery";
import {
  MEDIA_CONTROL_CLASS,
  MEDIA_DOT_THEME_ACTIVE_CLASS,
  MEDIA_DOT_THEME_IDLE_CLASS,
} from "@/shared/ui/media-frame";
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

const DROP_LINE_CLASS =
  "pointer-events-none absolute inset-x-6 z-10 h-1 rounded-full bg-[var(--main-blue)]";

export function EventImagePicker({
  files,
  onChange,
  disabled,
  resetKey,
  onPickError,
}: EventImagePickerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    index: number;
    edge: "before" | "after";
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const current = files[currentIndex];
  const gallerySwipe = useSwipeGallery({
    enabled: files.length > 1,
    onPrev: () =>
      setCurrentIndex((prev) => (prev === 0 ? files.length - 1 : prev - 1)),
    onNext: () =>
      setCurrentIndex((prev) =>
        prev === files.length - 1 ? 0 : prev + 1,
      ),
  });

  useEffect(() => {
    setCurrentIndex(0);
    setDraggedIndex(null);
    setDropTarget(null);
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

  const canReorder = files.length > 1 && !disabled;

  const handleDragOverRow = (event: React.DragEvent, index: number) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (draggedIndex === null || draggedIndex === index) {
      setDropTarget(null);
      return;
    }
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const edge: "before" | "after" =
      event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    setDropTarget((prev) =>
      prev?.index === index && prev.edge === edge ? prev : { index, edge },
    );
  };

  const handleDrop = (event: React.DragEvent, dropIndex: number) => {
    event.preventDefault();
    const edge =
      dropTarget?.index === dropIndex ? dropTarget.edge : "before";
    setDropTarget(null);
    if (!canReorder || draggedIndex === null) {
      setDraggedIndex(null);
      return;
    }
    let insertIndex = edge === "before" ? dropIndex : dropIndex + 1;
    if (draggedIndex < insertIndex) insertIndex -= 1;
    if (insertIndex === draggedIndex) {
      setDraggedIndex(null);
      return;
    }
    const next = [...files];
    const [dragged] = next.splice(draggedIndex, 1);
    next.splice(insertIndex, 0, dragged);
    onChange(next);
    setCurrentIndex(next.findIndex((file) => file.url === dragged.url));
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDropTarget(null);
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
          className="cursor-pointer rounded-lg border-2 border-dashed border-border p-6 text-center transition-colors hover:border-foreground/30"
          onClick={() => {
            if (disabled) return;
            fileInputRef.current?.click();
          }}
        >
          <Upload className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Нажмите для выбора изображений
          </p>
          <p className="mt-1 text-xs text-muted-foreground/80">
            JPG, PNG, WebP до 5MB (максимум {EVENT_IMAGE_MAX_COUNT} файлов). Для
            чёткости — от 1600px по ширине.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {current ? (
            <div
              className="relative touch-pan-y"
              onPointerDown={gallerySwipe.onPointerDown}
              onClickCapture={gallerySwipe.onClickCapture}
            >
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
                      className={`absolute top-1/2 left-2 z-10 hidden -translate-y-1/2 p-1 sm:flex ${MEDIA_CONTROL_CLASS}`}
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
                      className={`absolute top-1/2 right-2 z-10 hidden -translate-y-1/2 p-1 sm:flex ${MEDIA_CONTROL_CLASS}`}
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
                      className={`h-2 w-2 ${
                        index === currentIndex
                          ? MEDIA_DOT_THEME_ACTIVE_CLASS
                          : MEDIA_DOT_THEME_IDLE_CLASS
                      }`}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          <div
            className="space-y-2"
            onDragLeave={
              canReorder
                ? (event) => {
                    const nextTarget = event.relatedTarget as Node | null;
                    if (nextTarget && event.currentTarget.contains(nextTarget)) {
                      return;
                    }
                    setDropTarget(null);
                  }
                : undefined
            }
          >
            {files.map((imageFile, index) => (
              <div key={imageFile.id ?? `${imageFile.url}-${index}`} className="relative">
                {dropTarget?.index === index && dropTarget.edge === "before" ? (
                  <div
                    aria-hidden
                    className={cn(DROP_LINE_CLASS, "-top-1.5")}
                  />
                ) : null}
                <div
                  draggable={canReorder}
                  onDragStart={
                    canReorder
                      ? (event) => {
                          setDraggedIndex(index);
                          setDropTarget(null);
                          event.dataTransfer.effectAllowed = "move";
                          event.dataTransfer.setData("text/plain", String(index));
                        }
                      : undefined
                  }
                  onDragEnd={handleDragEnd}
                  onDragOver={
                    canReorder ? (event) => handleDragOverRow(event, index) : undefined
                  }
                  onDrop={canReorder ? (event) => handleDrop(event, index) : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-lg border border-input bg-transparent p-3 shadow-xs transition-all hover:border-foreground/25 hover:bg-accent",
                    canReorder && "cursor-move",
                    draggedIndex === index && "scale-95 opacity-50",
                  )}
                >
                  <div className="flex min-w-0 items-center space-x-3">
                    {canReorder ? (
                      <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : null}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-primary/10">
                      <Upload className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {imageFile.name}
                      </p>
                      {imageFile.size ? (
                        <p className="text-xs text-muted-foreground">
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
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                {dropTarget?.index === index && dropTarget.edge === "after" ? (
                  <div
                    aria-hidden
                    className={cn(DROP_LINE_CLASS, "-bottom-1.5")}
                  />
                ) : null}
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
