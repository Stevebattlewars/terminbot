import { NextRequest, NextResponse } from "next/server";
import { getAppointmentRepository } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { createCalendarEvent } from "@/lib/services/google-calendar";
import { appointmentCreateSchema, appointmentQuerySchema } from "@/lib/validation/appointment";
import { unknownError, validationError } from "@/lib/utils/api";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const query = appointmentQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    const appointments = await getAppointmentRepository().list(query);

    return NextResponse.json({ ok: true, appointments });
  } catch (error) {
    return unknownError(error, "Appointments could not be loaded");
  }
}

export async function POST(request: Request) {
  try {
    const payload = appointmentCreateSchema.safeParse(await request.json());

    if (!payload.success) {
      return validationError(payload.error);
    }

    const env = getEnv();
    const calendarEventId = await createCalendarEvent(payload.data, {
      clientEmail: env.GOOGLE_CLIENT_EMAIL,
      privateKey: env.GOOGLE_PRIVATE_KEY,
      calendarId: env.GOOGLE_CALENDAR_ID,
    });
    const appointment = await getAppointmentRepository().create({
      ...payload.data,
      calendarEventId,
    });

    return NextResponse.json({ ok: true, appointment }, { status: 201 });
  } catch (error) {
    return unknownError(error, "Appointment could not be created");
  }
}
