import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type { AppointmentRepository } from "@/lib/db/appointment-repository";
import type { Appointment, AppointmentFilters } from "@/lib/types";

const dataDir = path.join(process.cwd(), ".data");
const dataFile = path.join(dataDir, "appointments.json");

type Store = {
  appointments: Appointment[];
};

export function createJsonAppointmentRepository(): AppointmentRepository {
  return {
    async init() {
      await ensureStore();
    },

    async create(appointment) {
      const store = await readStore();
      const created: Appointment = {
        id: crypto.randomUUID(),
        name: appointment.name,
        phone: appointment.phone ?? null,
        email: appointment.email ?? null,
        comment: appointment.comment ?? null,
        agent: appointment.agent,
        appointmentDate: appointment.appointmentDate.toISOString(),
        telegramMessageId: appointment.telegramMessageId ?? null,
        calendarEventId: appointment.calendarEventId ?? null,
        reminderSent: false,
        createdAt: new Date().toISOString(),
      };

      store.appointments.push(created);
      await writeStore(store);

      return created;
    },

    async list(filters = {}) {
      const store = await readStore();
      return store.appointments
        .filter((appointment) => matchesFilters(appointment, filters))
        .sort(
          (left, right) =>
            new Date(left.appointmentDate).getTime() - new Date(right.appointmentDate).getTime(),
        );
    },

    async findById(id) {
      const store = await readStore();
      return store.appointments.find((appointment) => appointment.id === id) ?? null;
    },

    async findByTelegramMessageId(messageId) {
      const store = await readStore();
      return (
        store.appointments.find((appointment) => appointment.telegramMessageId === messageId) ??
        null
      );
    },

    async findDueForReminder(_now, windowEnd) {
      const store = await readStore();
      const to = windowEnd.getTime();

      return store.appointments
        .filter((appointment) => {
          const appointmentTime = new Date(appointment.appointmentDate).getTime();
          return !appointment.reminderSent && appointmentTime <= to;
        })
        .sort(
          (left, right) =>
            new Date(left.appointmentDate).getTime() - new Date(right.appointmentDate).getTime(),
        );
    },

    async update(id, appointment) {
      const store = await readStore();
      const index = store.appointments.findIndex((item) => item.id === id);

      if (index === -1) {
        return null;
      }

      const current = store.appointments[index];
      const updated: Appointment = {
        ...current,
        name: appointment.name ?? current.name,
        phone: appointment.phone !== undefined ? appointment.phone : current.phone,
        email: appointment.email !== undefined ? appointment.email : current.email,
        comment: appointment.comment !== undefined ? appointment.comment : current.comment,
        agent: appointment.agent ?? current.agent,
        appointmentDate:
          appointment.appointmentDate !== undefined
            ? appointment.appointmentDate.toISOString()
            : current.appointmentDate,
        calendarEventId:
          appointment.calendarEventId !== undefined
            ? appointment.calendarEventId
            : current.calendarEventId,
        reminderSent: appointment.reminderSent ?? current.reminderSent,
      };

      store.appointments[index] = updated;
      await writeStore(store);

      return updated;
    },

    async delete(id) {
      const store = await readStore();
      const nextAppointments = store.appointments.filter((appointment) => appointment.id !== id);
      const deleted = nextAppointments.length !== store.appointments.length;

      if (deleted) {
        await writeStore({ appointments: nextAppointments });
      }

      return deleted;
    },

    async markReminderSent(id) {
      await this.update(id, { reminderSent: true });
    },
  };
}

async function ensureStore(): Promise<void> {
  await mkdir(dataDir, { recursive: true });

  try {
    await readFile(dataFile, "utf8");
  } catch {
    await writeStore({ appointments: [] });
  }
}

async function readStore(): Promise<Store> {
  await ensureStore();
  const content = await readFile(dataFile, "utf8");

  return JSON.parse(content) as Store;
}

async function writeStore(store: Store): Promise<void> {
  await mkdir(dataDir, { recursive: true });
  await writeFile(dataFile, JSON.stringify(store, null, 2), "utf8");
}

function matchesFilters(appointment: Appointment, filters: AppointmentFilters): boolean {
  const query = filters.query?.toLowerCase();
  const name = filters.name?.toLowerCase();
  const phone = filters.phone?.toLowerCase();
  const agent = filters.agent?.toLowerCase();

  if (query && !combinedSearchText(appointment).includes(query)) return false;
  if (name && !appointment.name.toLowerCase().includes(name)) return false;
  if (phone && !(appointment.phone ?? "").toLowerCase().includes(phone)) return false;
  if (agent && !appointment.agent.toLowerCase().includes(agent)) return false;

  return true;
}

function combinedSearchText(appointment: Appointment): string {
  return [appointment.name, appointment.phone, appointment.agent]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}
