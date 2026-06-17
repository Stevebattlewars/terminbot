import { NextRequest, NextResponse } from "next/server";
import { getAppointmentRepository } from "@/lib/db";
import { getEnv } from "@/lib/env";
import {
  deleteCalendarEvent,
  updateCalendarEvent,
} from "@/lib/services/google-calendar";
import type { Appointment, NewAppointment } from "@/lib/types";
import { appointmentUpdateSchema, idParamSchema } from "@/lib/validation/appointment";
import { jsonError, unknownError, validationError } from "@/lib/utils/api";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = idParamSchema.parse(await context.params);
    const appointment = await getAppointmentRepository().findById(id);

    if (!appointment) {
      return jsonError("Appointment not found", 404);
    }

    return NextResponse.json({ ok: true, appointment });
  } catch (error) {
    return unknownError(error, "Appointment could not be loaded");
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = idParamSchema.parse(await context.params);
    const payload = appointmentUpdateSchema.safeParse(await request.json());

    if (!payload.success) {
      return validationError(payload.error);
    }

    const repository = getAppointmentRepository();
    const current = await repository.findById(id);

    if (!current) {
      return jsonError("Appointment not found", 404);
    }

    const updated = await repository.update(id, payload.data);

    if (!updated) {
      return jsonError("Appointment not found", 404);
    }

    if (updated.calendarEventId) {
      const env = getEnv();
      await updateCalendarEvent(updated.calendarEventId, toCalendarAppointment(updated), {
        clientEmail: env.GOOGLE_CLIENT_EMAIL,
        privateKey: env.GOOGLE_PRIVATE_KEY,
        calendarId: env.GOOGLE_CALENDAR_ID,
      });
    }

    return NextResponse.json({ ok: true, appointment: updated });
  } catch (error) {
    return unknownError(error, "Appointment could not be updated");
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = idParamSchema.parse(await context.params);
    const repository = getAppointmentRepository();
    const current = await repository.findById(id);

    if (!current) {
      return jsonError("Appointment not found", 404);
    }

    if (current.calendarEventId) {
      const env = getEnv();
      await deleteCalendarEvent(current.calendarEventId, {
        clientEmail: env.GOOGLE_CLIENT_EMAIL,
        privateKey: env.GOOGLE_PRIVATE_KEY,
        calendarId: env.GOOGLE_CALENDAR_ID,
      });
    }

    await repository.delete(id);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return unknownError(error, "Appointment could not be deleted");
  }
}

function toCalendarAppointment(appointment: Appointment): NewAppointment {
  return {
    name: appointment.name,
    phone: appointment.phone,
    email: appointment.email,
    comment: appointment.comment,
    agent: appointment.agent,
    appointmentDate: new Date(appointment.appointmentDate),
    telegramMessageId: appointment.telegramMessageId,
    calendarEventId: appointment.calendarEventId,
  };
}
