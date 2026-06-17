import { google } from "googleapis";
import { normalizeGooglePrivateKey } from "@/lib/env";
import type { NewAppointment } from "@/lib/types";

const APPOINTMENT_DURATION_MINUTES = 60;

export async function createCalendarEvent(
  appointment: NewAppointment,
  options: {
    clientEmail: string;
    privateKey: string;
    calendarId: string;
  },
): Promise<string> {
  const calendar = google.calendar({ version: "v3", auth: createAuth(options) });
  const start = appointment.appointmentDate;
  const end = new Date(start.getTime() + APPOINTMENT_DURATION_MINUTES * 60 * 1000);

  const response = await calendar.events.insert({
    calendarId: options.calendarId,
    requestBody: {
      summary: `${appointment.name} - ${appointment.agent}`,
      description: buildEventDescription(appointment),
      start: {
        dateTime: start.toISOString(),
        timeZone: "Europe/Berlin",
      },
      end: {
        dateTime: end.toISOString(),
        timeZone: "Europe/Berlin",
      },
    },
  });

  if (!response.data.id) {
    throw new Error("Google Calendar did not return an event ID");
  }

  return response.data.id;
}

export async function updateCalendarEvent(
  eventId: string,
  appointment: NewAppointment,
  options: {
    clientEmail: string;
    privateKey: string;
    calendarId: string;
  },
): Promise<void> {
  const calendar = google.calendar({ version: "v3", auth: createAuth(options) });
  const start = appointment.appointmentDate;
  const end = new Date(start.getTime() + APPOINTMENT_DURATION_MINUTES * 60 * 1000);

  await calendar.events.patch({
    calendarId: options.calendarId,
    eventId,
    requestBody: {
      summary: `${appointment.name} - ${appointment.agent}`,
      description: buildEventDescription(appointment),
      start: {
        dateTime: start.toISOString(),
        timeZone: "Europe/Berlin",
      },
      end: {
        dateTime: end.toISOString(),
        timeZone: "Europe/Berlin",
      },
    },
  });
}

export async function deleteCalendarEvent(
  eventId: string,
  options: {
    clientEmail: string;
    privateKey: string;
    calendarId: string;
  },
): Promise<void> {
  const calendar = google.calendar({ version: "v3", auth: createAuth(options) });

  await calendar.events.delete({
    calendarId: options.calendarId,
    eventId,
  });
}

export function buildEventDescription(appointment: NewAppointment): string {
  return [
    `Telefon: ${appointment.phone ?? "-"}`,
    `Email: ${appointment.email ?? "-"}`,
    "",
    "Kommentar:",
    appointment.comment ?? "-",
    "",
    "Agent:",
    appointment.agent,
  ].join("\n");
}

function createAuth(options: { clientEmail: string; privateKey: string }) {
  return new google.auth.JWT({
    email: options.clientEmail,
    key: normalizeGooglePrivateKey(options.privateKey),
    scopes: ["https://www.googleapis.com/auth/calendar"],
  });
}
