import { createJsonAppointmentRepository } from "@/lib/db/json";
import { createPostgresAppointmentRepository } from "@/lib/db/postgres";
import type { AppointmentRepository } from "@/lib/db/appointment-repository";

let repository: AppointmentRepository | null = null;

export function getAppointmentRepository(): AppointmentRepository {
  if (repository) {
    return repository;
  }

  const driver = process.env.STORAGE_DRIVER ?? (process.env.DATABASE_URL ? "postgres" : "json");
  repository =
    driver === "postgres"
      ? createPostgresAppointmentRepository()
      : createJsonAppointmentRepository();

  return repository;
}
