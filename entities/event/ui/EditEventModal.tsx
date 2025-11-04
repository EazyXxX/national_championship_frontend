"use client";

import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { useMutation, useApolloClient } from "@apollo/client";
import { UPDATE_EVENT } from "../model/mutations";
import { Upload, X, ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { GET_ALL_EVENTS, GET_EVENT } from "../model/queries";

// Тип для файла изображения (локальный или уже загруженный)
type ImageFile = {
  file?: File; // только для новых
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
};

export function EditEventModal({ isOpen, onClose, eventId, eventName, initialData }: EditEventModalProps) {
  // Инициализация формы
  const [formData, setFormData] = useState({
    title: initialData.title,
    date: initialData.date,
    location: initialData.location,
    description: initialData.description
  });

  // Инициализация изображений из imageUrl + imageUrls
  const [selectedFiles, setSelectedFiles] = useState<ImageFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const client = useApolloClient();

  const validateImageUrl = (url: string): Promise<boolean> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = url;
    });
  };

  // Сброс и инициализация при открытии/смене initialData
  useEffect(() => {
    setFormData({
      title: initialData.title,
      date: initialData.date,
      location: initialData.location,
      description: initialData.description
    });
    // Собираем уникальные URL (imageUrl + imageUrls)
    const urls = [initialData.imageUrl, ...(initialData.imageUrls || [])].filter(Boolean);
    const uniqueUrls = Array.from(new Set(urls));
    setSelectedFiles(
      uniqueUrls.map((url, idx) => ({
        url,
        name: `image${idx + 1}`,
        size: 0, // неизвестно, но не используется
        hasError: false,
      }))
    );
    setCurrentImageIndex(0);
  }, [isOpen, initialData]);

  const [updateEvent, { loading }] = useMutation(UPDATE_EVENT, {
    onCompleted: () => {
      onClose();
      toast.success("Событие обновлено!");
    },
    update: (cache, { data: { updateEvent } }) => {
      try {
        // Обновляем список всех событий
        const existingEvents = cache.readQuery<{ events: any[] }>({ query: GET_ALL_EVENTS });
        if (existingEvents) {
          cache.writeQuery({
            query: GET_ALL_EVENTS,
            data: {
              events: existingEvents.events.map((event) =>
                String(event.id) === String(updateEvent.id) ? updateEvent : event
              )
            }
          });
        }

        // Обновляем конкретное событие, если оно загружено
        try {
          cache.writeQuery({
            query: GET_EVENT,
            variables: { eventId: String(eventId) },
            data: { event: updateEvent }
          });
        } catch (e) {
          // Игнорируем, если событие не было загружено в cache
        }
      } catch (error) {
        console.error("Error updating cache after updating event:", error);
      }
    }
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (selectedFiles.length + files.length > 5) {
      toast.error("Максимальное количество изображений: 5");
      return;
    }
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        toast.error(`Файл "${file.name}" не является изображением`);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`Файл "${file.name}" превышает 5MB`);
        return;
      }
    }
    setIsUploading(true);
    try {
      const newImageFiles: ImageFile[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("images", file);
        const uploadRes = await fetch("http://localhost:5000/upload/images/event", {
          method: "POST",
          body: formData,
        });
        if (!uploadRes.ok) {
          throw new Error(`Ошибка загрузки файла "${file.name}"`);
        }
        const { urls } = await uploadRes.json();
        const uploadedUrl = urls[0];
        const isValid = await validateImageUrl(uploadedUrl);
        if (!isValid) {
          toast.error(`Изображение "${file.name}" не удалось отобразить`);
        }
        newImageFiles.push({
          file,
          url: uploadedUrl,
          name: file.name,
          size: file.size,
          hasError: !isValid,
          errorMessage: !isValid ? "Ошибка загрузки изображения" : undefined
        });
      }
      setSelectedFiles(prev => [...prev, ...newImageFiles]);
      const errorsCount = newImageFiles.filter(f => f.hasError).length;
      const successCount = newImageFiles.length - errorsCount;
      if (successCount > 0) toast.success(`Загружено ${successCount} изображений!`);
      if (errorsCount > 0) toast.error(`Не удалось отобразить ${errorsCount} изображений`);
    } catch (err) {
      toast.error("Ошибка при загрузке изображений");
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    if (currentImageIndex >= selectedFiles.length - 1) {
      setCurrentImageIndex(Math.max(0, selectedFiles.length - 2));
    }
  };

  // Drag and Drop функции
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };
  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      return;
    }
    setSelectedFiles(prev => {
      const newFiles = [...prev];
      const draggedFile = newFiles[draggedIndex];
      newFiles.splice(draggedIndex, 1);
      newFiles.splice(dropIndex, 0, draggedFile);
      // После перестановки ищем draggedFile по url и выставляем currentImageIndex на новое место
      const newIdx = newFiles.findIndex(f => f.url === draggedFile.url);
      setCurrentImageIndex(newIdx);
      return newFiles;
    });
    setDraggedIndex(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    try {
      const imageUrls = selectedFiles.filter(f => !f.hasError).map(img => img.url);
      const mainImageUrl = imageUrls.length > 0 ? imageUrls[0] : null;
      if (!formData.date) {
        toast.error("Пожалуйста, выберите дату события");
        setIsUploading(false);
        return;
      }
      const dateObj = new Date(formData.date);
      if (isNaN(dateObj.getTime())) {
        toast.error("Неверный формат даты");
        setIsUploading(false);
        return;
      }
      const formattedDate = dateObj.toISOString();
      await updateEvent({
        variables: {
          id: eventId,
          title: formData.title,
          description: formData.description,
          date: formattedDate,
          location: formData.location,
          imageUrl: mainImageUrl,
          imageUrls: imageUrls.length > 0 ? imageUrls : null
        }
      });
    } catch (error) {
      console.error('Error updating event:', error);
      toast.error("Ошибка при обновлении события");
    } finally {
      setIsUploading(false);
    }
  };

  const nextImage = () => {
    setCurrentImageIndex(prev =>
      prev === selectedFiles.length - 1 ? 0 : prev + 1
    );
  };
  const prevImage = () => {
    setCurrentImageIndex(prev =>
      prev === 0 ? selectedFiles.length - 1 : prev - 1
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Редактировать событие {eventName}</DialogTitle>
        </DialogHeader>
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
            <Input
              id="date"
              name="date"
              type="datetime-local"
              value={formData.date}
              onChange={handleChange}
              required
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
            {selectedFiles.length === 0 ? (
              <div
                className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center cursor-pointer hover:border-gray-400 dark:hover:border-gray-500 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {isUploading ? "Загрузка..." : "Нажмите для выбора изображений"}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  JPG, PNG до 5MB (максимум 5 файлов)
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Карусель изображений */}
                <div className="relative">
                  <div className="relative h-48 w-full rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
                    {selectedFiles[currentImageIndex] && (
                      <img
                        src={selectedFiles[currentImageIndex].url}
                        alt={selectedFiles[currentImageIndex].name}
                        className="w-full h-full object-cover"
                        onError={() => {
                          setSelectedFiles(prev => prev.map((f, i) => i === currentImageIndex ? { ...f, hasError: true, errorMessage: "Ошибка загрузки изображения" } : f));
                          toast.error("Ошибка загрузки изображения");
                        }}
                      />
                    )}
                    {/* Overlay ошибки */}
                    {selectedFiles[currentImageIndex]?.hasError && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <span className="text-white text-sm font-medium">{selectedFiles[currentImageIndex].errorMessage || "Ошибка загрузки изображения"}</span>
                      </div>
                    )}
                    {/* Навигационные кнопки */}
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
                  {/* Индикаторы */}
                  {selectedFiles.length > 1 && (
                    <div className="flex justify-center mt-2 space-x-1">
                      {selectedFiles.map((_, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => setCurrentImageIndex(index)}
                          className={`w-2 h-2 rounded-full transition-colors ${index === currentImageIndex
                            ? 'bg-blue-500'
                            : 'bg-gray-300 dark:bg-gray-600'
                            }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
                {/* Список файлов с drag & drop */}
                <div className="space-y-2">
                  {selectedFiles.map((imageFile, index) => (
                    <div
                      key={index}
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, index)}
                      className={`flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-move transition-all ${draggedIndex === index ? 'opacity-50 scale-95' : ''
                        } ${draggedIndex !== null && draggedIndex !== index ? 'hover:bg-gray-100 dark:hover:bg-gray-700' : ''}`}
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
                            {imageFile.size ? (imageFile.size / 1024 / 1024).toFixed(2) + ' MB' : ''}
                          </p>
                          {imageFile.hasError && (
                            <p className="text-xs text-red-500">{imageFile.errorMessage || "Ошибка загрузки изображения"}</p>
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
                {/* Кнопка добавления еще файлов */}
                {selectedFiles.length < 5 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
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
        {/* Кнопки внизу модалки */}
        <div className="flex justify-end space-x-2 pt-4 border-t border-gray-200 dark:border-gray-700 flex-shrink-0">
          <Button type="button" variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" disabled={loading || isUploading} onClick={handleSubmit}>
            {loading || isUploading ? "Сохранение..." : "Сохранить"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
} 