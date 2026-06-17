export type Appointment = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  comment: string | null;
  agent: string;
  appointmentDate: string;
  telegramMessageId: string | null;
  calendarEventId: string | null;
  reminderSent: boolean;
  createdAt: string;
};

export type NewAppointment = {
  name: string;
  phone?: string | null;
  email?: string | null;
  comment?: string | null;
  agent: string;
  appointmentDate: Date;
  telegramMessageId?: string | null;
  calendarEventId?: string | null;
};

export type AppointmentUpdate = Partial<
  Pick<
    NewAppointment,
    "name" | "phone" | "email" | "comment" | "agent" | "appointmentDate" | "calendarEventId"
  >
> & {
  reminderSent?: boolean;
};

export type AppointmentFilters = {
  query?: string;
  name?: string;
  phone?: string;
  agent?: string;
};

export type ParsedAppointment = {
  name?: string;
  phone?: string;
  email?: string;
  comment?: string;
  agent?: string;
  appointmentDate?: Date;
  rawDate?: string;
};
