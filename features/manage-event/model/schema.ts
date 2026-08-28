import { z } from "zod";

const title = z.string().trim().min(1, "Укажите название события");
const location = z.string().trim().min(1, "Укажите место проведения");
const description = z.string().optional();
const dateRequired = z.date({
  required_error: "Выберите дату события",
  invalid_type_error: "Выберите дату события",
});

export const createEventSchema = z.object({
  title,
  location,
  description,
  date: dateRequired.refine((value) => value.getTime() > Date.now(), {
    message: "Дата события должна быть позже текущей",
  }),
});

export const editEventSchema = z.object({
  title,
  location,
  description,
  date: dateRequired,
});

export type CreateEventFormValues = z.infer<typeof createEventSchema>;
export type EditEventFormValues = z.infer<typeof editEventSchema>;
