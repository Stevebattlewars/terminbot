import type { ParsedAppointment } from "@/lib/types";
import { parseGermanDateTime } from "@/lib/utils/date";

type Field = keyof ParsedAppointment;

const fieldAliases: Record<string, Field> = {
  name: "name",
  kunde: "name",
  telefon: "phone",
  tel: "phone",
  nummer: "phone",
  phone: "phone",
  email: "email",
  mail: "email",
  "e-mail": "email",
  wann: "rawDate",
  datum: "rawDate",
  zeit: "rawDate",
  kommentar: "comment",
  comment: "comment",
  notiz: "comment",
  agent: "agent",
  berater: "agent",
};

export function parseAppointmentMessage(text: string): ParsedAppointment | null {
  if (!text.trimStart().toLowerCase().startsWith("termin:")) {
    return null;
  }

  const parsed: ParsedAppointment = {};
  let activeField: Field | null = null;
  const lines = text.split(/\r?\n/).slice(1);

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      continue;
    }

    const fieldMatch = line.match(/^([^:]{2,40}):\s*(.*)$/);

    if (fieldMatch) {
      const field = normalizeField(fieldMatch[1]);
      const value = fieldMatch[2].trim();

      if (field) {
        assignField(parsed, field, value);
        activeField = field;
        continue;
      }
    }

    if (activeField === "comment" && parsed.comment) {
      parsed.comment = `${parsed.comment}\n${line}`;
    }
  }

  if (parsed.rawDate) {
    const appointmentDate = parseGermanDateTime(parsed.rawDate);

    if (appointmentDate) {
      parsed.appointmentDate = appointmentDate;
    }
  }

  return parsed;
}

export function hasRequiredAppointmentFields(parsed: ParsedAppointment): parsed is ParsedAppointment & {
  name: string;
  agent: string;
  appointmentDate: Date;
} {
  return Boolean(parsed.name && parsed.agent && parsed.appointmentDate);
}

function normalizeField(label: string): Field | null {
  const key = label
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[ä]/g, "ae")
    .replace(/[ö]/g, "oe")
    .replace(/[ü]/g, "ue")
    .replace(/[ß]/g, "ss");

  return fieldAliases[key] ?? null;
}

function assignField(parsed: ParsedAppointment, field: Field, value: string): void {
  const normalized = value.trim();

  if (!normalized) {
    return;
  }

  if (field === "appointmentDate") {
    return;
  }

  parsed[field] = normalized as never;
}
