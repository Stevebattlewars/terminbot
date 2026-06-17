import { NextResponse } from "next/server";
import { getAppointmentRepository } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { createCalendarEvent } from "@/lib/services/google-calendar";
import { hasRequiredAppointmentFields, parseAppointmentMessage } from "@/lib/services/parser";
import {
  isSourceGroup,
  isValidTelegramSecret,
  type TelegramUpdate,
} from "@/lib/services/telegram";
import { appointmentCreateSchema } from "@/lib/validation/appointment";
import { jsonError, unknownError, validationError } from "@/lib/utils/api";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const env = getEnv();

    if (!isValidTelegramSecret(request, env.TELEGRAM_WEBHOOK_SECRET)) {
      return jsonError("Invalid Telegram webhook secret", 401);
    }

    const update = (await request.json()) as TelegramUpdate;

    if (!isSourceGroup(update, env.TELEGRAM_SOURCE_GROUP_ID)) {
      return NextResponse.json({ ok: true, ignored: "not_source_group" });
    }

    const messageText = update.message?.text;
    const messageId = update.message?.message_id;

    if (!messageText || messageId === undefined) {
      return NextResponse.json({ ok: true, ignored: "no_text_message" });
    }

    const parsed = parseAppointmentMessage(messageText);

    if (!parsed) {
      return NextResponse.json({ ok: true, ignored: "not_appointment_format" });
    }

    if (!hasRequiredAppointmentFields(parsed)) {
      return NextResponse.json({
        ok: true,
        ignored: "missing_required_fields",
        required: ["Name", "Wann", "Agent"],
      });
    }

    const repository = getAppointmentRepository();
    const telegramMessageId = String(messageId);
    const existing = await repository.findByTelegramMessageId(telegramMessageId);

    if (existing) {
      return NextResponse.json({ ok: true, appointment: existing, duplicate: true });
    }

    const appointmentInput = appointmentCreateSchema.safeParse({
      name: parsed.name,
      phone: parsed.phone,
      email: parsed.email,
      comment: parsed.comment,
      agent: parsed.agent,
      appointmentDate: parsed.appointmentDate,
      telegramMessageId,
    });

    if (!appointmentInput.success) {
      return validationError(appointmentInput.error);
    }

    const calendarEventId = await createCalendarEvent(appointmentInput.data, {
      clientEmail: env.GOOGLE_CLIENT_EMAIL,
      privateKey: env.GOOGLE_PRIVATE_KEY,
      calendarId: env.GOOGLE_CALENDAR_ID,
    });

    const appointment = await repository.create({
      ...appointmentInput.data,
      calendarEventId,
    });

    return NextResponse.json({ ok: true, appointment });
  } catch (error) {
    return unknownError(error, "Telegram webhook failed");
  }
}
