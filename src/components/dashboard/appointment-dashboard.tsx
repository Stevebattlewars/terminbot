"use client";

import { useMemo, useState } from "react";
import type { Appointment } from "@/lib/types";
import { formatGermanDateTime } from "@/lib/utils/date";

type Props = {
  initialAppointments: Appointment[];
};

type EditForm = {
  id: string;
  name: string;
  phone: string;
  email: string;
  comment: string;
  agent: string;
  appointmentDate: string;
};

export function AppointmentDashboard({ initialAppointments }: Props) {
  const [appointments, setAppointments] = useState(initialAppointments);
  const [filters, setFilters] = useState({ name: "", phone: "", agent: "" });
  const [editing, setEditing] = useState<EditForm | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const nameMatch = appointment.name.toLowerCase().includes(filters.name.toLowerCase());
      const phoneMatch = (appointment.phone ?? "")
        .toLowerCase()
        .includes(filters.phone.toLowerCase());
      const agentMatch = appointment.agent.toLowerCase().includes(filters.agent.toLowerCase());

      return nameMatch && phoneMatch && agentMatch;
    });
  }, [appointments, filters]);

  async function refresh() {
    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch("/api/appointments", { cache: "no-store" });
      const payload = (await response.json()) as {
        ok: boolean;
        appointments?: Appointment[];
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.appointments) {
        throw new Error(payload.error ?? "Termine konnten nicht geladen werden");
      }

      setAppointments(payload.appointments);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unbekannter Fehler");
    } finally {
      setIsLoading(false);
    }
  }

  async function deleteAppointment(id: string) {
    if (!window.confirm("Diesen Termin wirklich loeschen?")) {
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/appointments/${id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as { ok: boolean; error?: string };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error ?? "Termin konnte nicht geloescht werden");
      }

      setAppointments((current) => current.filter((appointment) => appointment.id !== id));
      setMessage("Termin wurde geloescht.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unbekannter Fehler");
    } finally {
      setIsLoading(false);
    }
  }

  async function saveAppointment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editing) {
      return;
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/appointments/${editing.id}`, {
        method: "PUT",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          name: editing.name,
          phone: editing.phone,
          email: editing.email,
          comment: editing.comment,
          agent: editing.agent,
          appointmentDate: new Date(editing.appointmentDate).toISOString(),
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        appointment?: Appointment;
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.appointment) {
        throw new Error(payload.error ?? "Termin konnte nicht gespeichert werden");
      }

      setAppointments((current) =>
        current.map((appointment) =>
          appointment.id === payload.appointment?.id ? payload.appointment : appointment,
        ),
      );
      setEditing(null);
      setMessage("Termin wurde gespeichert.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unbekannter Fehler");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-4 backdrop-blur md:p-6">
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
        <SearchInput
          label="Suche nach Name"
          value={filters.name}
          onChange={(value) => setFilters((current) => ({ ...current, name: value }))}
        />
        <SearchInput
          label="Suche nach Telefonnummer"
          value={filters.phone}
          onChange={(value) => setFilters((current) => ({ ...current, phone: value }))}
        />
        <SearchInput
          label="Suche nach Agent"
          value={filters.agent}
          onChange={(value) => setFilters((current) => ({ ...current, agent: value }))}
        />
        <button
          type="button"
          onClick={refresh}
          disabled={isLoading}
          className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50 md:self-end"
        >
          Aktualisieren
        </button>
      </div>

      {message ? (
        <div className="mt-4 rounded-2xl border border-blue-400/20 bg-blue-500/10 px-4 py-3 text-sm text-blue-100">
          {message}
        </div>
      ) : null}

      <div className="mt-6 overflow-hidden rounded-3xl border border-white/10">
        <div className="hidden grid-cols-[1.3fr_1fr_1fr_1fr_1fr_auto] gap-4 border-b border-white/10 bg-slate-900/80 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400 lg:grid">
          <span>Kunde</span>
          <span>Telefon</span>
          <span>Agent</span>
          <span>Termin</span>
          <span>Erinnerung</span>
          <span>Aktionen</span>
        </div>

        <div className="divide-y divide-white/10">
          {filteredAppointments.length > 0 ? (
            filteredAppointments.map((appointment) => (
              <article
                key={appointment.id}
                className="grid gap-4 bg-slate-950/40 px-5 py-5 text-sm text-slate-200 lg:grid-cols-[1.3fr_1fr_1fr_1fr_1fr_auto] lg:items-center"
              >
                <div>
                  <p className="font-semibold text-white">{appointment.name}</p>
                  <p className="mt-1 text-xs text-slate-400">{appointment.email ?? "Keine E-Mail"}</p>
                </div>
                <DashboardField label="Telefon" value={appointment.phone ?? "-"} />
                <DashboardField label="Agent" value={appointment.agent} />
                <DashboardField label="Termin" value={formatGermanDateTime(appointment.appointmentDate)} />
                <div>
                  <span
                    className={
                      appointment.reminderSent
                        ? "inline-flex rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200"
                        : "inline-flex rounded-full border border-amber-400/20 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-200"
                    }
                  >
                    {appointment.reminderSent ? "Gesendet" : "Offen"}
                  </span>
                </div>
                <div className="flex gap-2 lg:justify-end">
                  <button
                    type="button"
                    onClick={() => setEditing(toEditForm(appointment))}
                    className="rounded-xl bg-blue-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-400"
                  >
                    Bearbeiten
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAppointment(appointment.id)}
                    className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-100 transition hover:bg-red-500/20"
                  >
                    Loeschen
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="bg-slate-950/40 px-5 py-10 text-center text-sm text-slate-400">
              Keine Termine gefunden.
            </div>
          )}
        </div>
      </div>

      {editing ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur">
          <form
            onSubmit={saveAppointment}
            className="w-full max-w-2xl rounded-[2rem] border border-white/10 bg-slate-950 p-6 shadow-glow"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-white">Termin bearbeiten</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Aenderungen werden auch mit Google Calendar synchronisiert.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
              >
                Schliessen
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <FormInput label="Name" value={editing.name} onChange={(name) => setEditing({ ...editing, name })} required />
              <FormInput label="Agent" value={editing.agent} onChange={(agent) => setEditing({ ...editing, agent })} required />
              <FormInput label="Telefon" value={editing.phone} onChange={(phone) => setEditing({ ...editing, phone })} />
              <FormInput label="E-Mail" type="email" value={editing.email} onChange={(email) => setEditing({ ...editing, email })} />
              <FormInput
                label="Termin"
                type="datetime-local"
                value={editing.appointmentDate}
                onChange={(appointmentDate) => setEditing({ ...editing, appointmentDate })}
                required
              />
              <label className="md:col-span-2">
                <span className="mb-2 block text-sm font-medium text-slate-300">Kommentar</span>
                <textarea
                  value={editing.comment}
                  onChange={(event) => setEditing({ ...editing, comment: event.target.value })}
                  rows={5}
                  className="w-full rounded-2xl border-white/10 bg-slate-900 text-white placeholder:text-slate-500 focus:border-blue-400 focus:ring-blue-400"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="rounded-2xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Speichern
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}

function SearchInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      <span className="mb-2 block text-sm font-medium text-slate-300">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border-white/10 bg-slate-900 text-white placeholder:text-slate-500 focus:border-blue-400 focus:ring-blue-400"
        placeholder="Suchbegriff eingeben"
      />
    </label>
  );
}

function FormInput({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label>
      <span className="mb-2 block text-sm font-medium text-slate-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        className="w-full rounded-2xl border-white/10 bg-slate-900 text-white placeholder:text-slate-500 focus:border-blue-400 focus:ring-blue-400"
      />
    </label>
  );
}

function DashboardField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 lg:hidden">
        {label}
      </span>
      <span>{value}</span>
    </div>
  );
}

function toEditForm(appointment: Appointment): EditForm {
  return {
    id: appointment.id,
    name: appointment.name,
    phone: appointment.phone ?? "",
    email: appointment.email ?? "",
    comment: appointment.comment ?? "",
    agent: appointment.agent,
    appointmentDate: toDateTimeLocal(appointment.appointmentDate),
  };
}

function toDateTimeLocal(isoDate: string): string {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(isoDate));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}
