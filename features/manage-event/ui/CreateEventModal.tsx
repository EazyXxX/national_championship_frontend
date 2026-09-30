"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { Input } from "@/shared/ui/input";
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
import { notify } from "@/shared/ui/notify";
import { DateTimePicker } from "@/shared/ui/date-time-picker";
import { toUserErrorMessage } from "@/shared/api/http";
import { startOfTomorrow } from "date-fns";
import {
  createEvent,
  updateEvent,
  uploadEventImage,
  type EventDto,
} from "@/entities/event";
import { EventImagePicker } from "./EventImagePicker";
import {
  createEventSchema,
  type CreateEventFormValues,
} from "@/features/manage-event";
import { type EventImageFile } from "../model/eventImageFile";

type CreateEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (created?: EventDto) => void;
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

  // Stable identity: a new Date object every render would re-trigger effects
  // inside DateTimePicker on every render and reset the sheet state.
  const minDate = useMemo(() => startOfTomorrow(), []);
  const [selectedFiles, setSelectedFiles] = useState<EventImageFile[]>([]);
  const [imagesError, setImagesError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      prev.forEach((file) => {
        if (file.url.startsWith("blob:")) URL.revokeObjectURL(file.url);
      });
      return [];
    });
    setIsSubmitting(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (open) return;
    resetForm();
    onClose();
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

      const uploaded = [];
      for (const imageFile of selectedFiles) {
        if (!imageFile.file || imageFile.hasError) continue;
        uploaded.push(await uploadEventImage(created.id, imageFile.file));
      }

      // Ответ последней выполненной мутации — итоговое состояние события.
      // Без картинок `createEvent` уже вернул его, с картинками — `updateEvent`.
      let updated = created;
      if (uploaded.length > 0) {
        updated = await updateEvent(created.id, {
          imageUrl: uploaded[0].imageUrl,
        });
      }

      resetForm();
      onClose();
      onSuccess?.(updated);
      notify.success("Событие создано!");
    } catch (error) {
      // Ошибка показывается в самой форме (а не тостом): человек ещё в модалке.
      setSubmitError(toUserErrorMessage(error, "Не удалось создать событие"));
      console.error("Error creating event:", error);
    } finally {
      setIsSubmitting(false);
    }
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
                <FormLabel required>Дата и время</FormLabel>
                <DateTimePicker
                  date={field.value}
                  onSelect={field.onChange}
                  placeholder="Выберите дату события"
                  minDate={minDate}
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
            <EventImagePicker
              files={selectedFiles}
              onChange={(files) => {
                setImagesError("");
                setSelectedFiles(files);
              }}
              disabled={isSubmitting}
              resetKey={isOpen ? "open" : "closed"}
              onPickError={setImagesError}
            />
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
