import { z } from "zod";

const nullableText = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : null))
  .nullable()
  .optional();

export const appointmentCreateSchema = z.object({
  name: z.string().trim().min(1, "Name ist erforderlich"),
  phone: nullableText,
  email: nullableText.pipe(z.string().email("Ungueltige E-Mail").nullable().optional()),
  comment: nullableText,
  agent: z.string().trim().min(1, "Agent ist erforderlich"),
  appointmentDate: z.coerce.date(),
  telegramMessageId: nullableText,
  calendarEventId: nullableText,
});

export const appointmentUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Name ist erforderlich").optional(),
    phone: nullableText,
    email: nullableText.pipe(z.string().email("Ungueltige E-Mail").nullable().optional()),
    comment: nullableText,
    agent: z.string().trim().min(1, "Agent ist erforderlich").optional(),
    appointmentDate: z.coerce.date().optional(),
    calendarEventId: nullableText,
    reminderSent: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Keine Aenderungen angegeben");

export const appointmentQuerySchema = z.object({
  query: z.string().trim().optional(),
  name: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  agent: z.string().trim().optional(),
});

export const idParamSchema = z.object({
  id: z.string().uuid("Ungueltige Termin-ID"),
});
