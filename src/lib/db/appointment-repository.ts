import type {
  Appointment,
  AppointmentFilters,
  AppointmentUpdate,
  NewAppointment,
} from "@/lib/types";

export type AppointmentRepository = {
  init(): Promise<void>;
  create(appointment: NewAppointment): Promise<Appointment>;
  list(filters?: AppointmentFilters): Promise<Appointment[]>;
  findById(id: string): Promise<Appointment | null>;
  findByTelegramMessageId(messageId: string): Promise<Appointment | null>;
  findDueForReminder(now: Date, windowEnd: Date): Promise<Appointment[]>;
  update(id: string, appointment: AppointmentUpdate): Promise<Appointment | null>;
  delete(id: string): Promise<boolean>;
  markReminderSent(id: string): Promise<void>;
};
