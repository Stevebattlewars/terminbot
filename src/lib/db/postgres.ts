import { Pool, type QueryResultRow } from "pg";
import type { AppointmentRepository } from "@/lib/db/appointment-repository";
import type { Appointment, AppointmentUpdate } from "@/lib/types";

declare global {
  // eslint-disable-next-line no-var
  var __lumivonPgPool: Pool | undefined;
}

const schemaSql = `
CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  comment TEXT,
  agent TEXT NOT NULL,
  appointment_date TIMESTAMPTZ NOT NULL,
  telegram_message_id TEXT,
  calendar_event_id TEXT,
  reminder_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointments_date_reminder
  ON appointments (appointment_date, reminder_sent);

CREATE INDEX IF NOT EXISTS idx_appointments_search
  ON appointments (LOWER(name), LOWER(agent), phone);

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_telegram_message
  ON appointments (telegram_message_id)
  WHERE telegram_message_id IS NOT NULL;
`;

function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required when STORAGE_DRIVER=postgres");
  }

  if (!globalThis.__lumivonPgPool) {
    globalThis.__lumivonPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : undefined,
    });
  }

  return globalThis.__lumivonPgPool;
}

let initPromise: Promise<void> | null = null;

async function ensureInitialized(): Promise<void> {
  initPromise ??= getPool().query(schemaSql).then(() => undefined);
  await initPromise;
}

export function createPostgresAppointmentRepository(): AppointmentRepository {
  return {
    async init() {
      await ensureInitialized();
    },

    async create(appointment) {
      await ensureInitialized();
      const result = await getPool().query(
        `INSERT INTO appointments (
          id, name, phone, email, comment, agent, appointment_date,
          telegram_message_id, calendar_event_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          crypto.randomUUID(),
          appointment.name,
          appointment.phone ?? null,
          appointment.email ?? null,
          appointment.comment ?? null,
          appointment.agent,
          appointment.appointmentDate,
          appointment.telegramMessageId ?? null,
          appointment.calendarEventId ?? null,
        ],
      );

      return mapAppointment(result.rows[0]);
    },

    async list(filters = {}) {
      await ensureInitialized();
      const clauses: string[] = [];
      const values: string[] = [];

      addFilter(clauses, values, "name", filters.name);
      addFilter(clauses, values, "phone", filters.phone, false);
      addFilter(clauses, values, "agent", filters.agent);

      if (filters.query) {
        values.push(`%${filters.query.toLowerCase()}%`);
        const index = values.length;
        clauses.push(
          `(LOWER(name) LIKE $${index} OR LOWER(agent) LIKE $${index} OR phone LIKE $${index})`,
        );
      }

      const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
      const result = await getPool().query(
        `SELECT * FROM appointments ${where} ORDER BY appointment_date ASC`,
        values,
      );

      return result.rows.map(mapAppointment);
    },

    async findById(id) {
      await ensureInitialized();
      const result = await getPool().query("SELECT * FROM appointments WHERE id = $1", [id]);
      return result.rowCount ? mapAppointment(result.rows[0]) : null;
    },

    async findByTelegramMessageId(messageId) {
      await ensureInitialized();
      const result = await getPool().query(
        "SELECT * FROM appointments WHERE telegram_message_id = $1",
        [messageId],
      );
      return result.rowCount ? mapAppointment(result.rows[0]) : null;
    },

    async findDueForReminder(_now, windowEnd) {
      await ensureInitialized();
      const result = await getPool().query(
        `SELECT * FROM appointments
         WHERE reminder_sent = FALSE
           AND appointment_date <= $1
         ORDER BY appointment_date ASC`,
        [windowEnd],
      );

      return result.rows.map(mapAppointment);
    },

    async update(id, appointment) {
      await ensureInitialized();
      const entries = Object.entries(toDatabaseUpdate(appointment));

      if (entries.length === 0) {
        return this.findById(id);
      }

      const setClause = entries
        .map(([key], index) => `${key} = $${index + 2}`)
        .join(", ");
      const values = entries.map(([, value]) => value);
      const result = await getPool().query(
        `UPDATE appointments SET ${setClause} WHERE id = $1 RETURNING *`,
        [id, ...values],
      );

      return result.rowCount ? mapAppointment(result.rows[0]) : null;
    },

    async delete(id) {
      await ensureInitialized();
      const result = await getPool().query("DELETE FROM appointments WHERE id = $1", [id]);
      return (result.rowCount ?? 0) > 0;
    },

    async markReminderSent(id) {
      await ensureInitialized();
      await getPool().query("UPDATE appointments SET reminder_sent = TRUE WHERE id = $1", [id]);
    },
  };
}

function addFilter(
  clauses: string[],
  values: string[],
  column: "name" | "phone" | "agent",
  value?: string,
  lower = true,
) {
  if (!value) {
    return;
  }

  values.push(`%${lower ? value.toLowerCase() : value}%`);
  const index = values.length;
  clauses.push(lower ? `LOWER(${column}) LIKE $${index}` : `${column} LIKE $${index}`);
}

function toDatabaseUpdate(update: AppointmentUpdate): Record<string, unknown> {
  const fields: Record<string, unknown> = {};

  if (update.name !== undefined) fields.name = update.name;
  if (update.phone !== undefined) fields.phone = update.phone;
  if (update.email !== undefined) fields.email = update.email;
  if (update.comment !== undefined) fields.comment = update.comment;
  if (update.agent !== undefined) fields.agent = update.agent;
  if (update.appointmentDate !== undefined) fields.appointment_date = update.appointmentDate;
  if (update.calendarEventId !== undefined) fields.calendar_event_id = update.calendarEventId;
  if (update.reminderSent !== undefined) fields.reminder_sent = update.reminderSent;

  return fields;
}

function mapAppointment(row: QueryResultRow): Appointment {
  return {
    id: String(row.id),
    name: String(row.name),
    phone: row.phone ?? null,
    email: row.email ?? null,
    comment: row.comment ?? null,
    agent: String(row.agent),
    appointmentDate: new Date(row.appointment_date).toISOString(),
    telegramMessageId: row.telegram_message_id ?? null,
    calendarEventId: row.calendar_event_id ?? null,
    reminderSent: Boolean(row.reminder_sent),
    createdAt: new Date(row.created_at).toISOString(),
  };
}
