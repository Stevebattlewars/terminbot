import { getAppointmentRepository } from "@/lib/db";
import { AppointmentDashboard } from "@/components/dashboard/appointment-dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const appointments = await getAppointmentRepository().list();

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-8">
        <section className="overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/70 p-6 shadow-glow backdrop-blur md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.35em] text-blue-300">
                LUMIVON
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-5xl">
                Termin Dashboard
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300 md:text-base">
                Ueberwache erkannte Telegram-Termine, bearbeite Kundendaten und pruefe den
                Erinnerungsstatus.
              </p>
            </div>
            <div className="rounded-2xl border border-blue-400/20 bg-blue-500/10 px-5 py-4 text-sm text-blue-100">
              <span className="block text-2xl font-semibold text-white">{appointments.length}</span>
              gespeicherte Termine
            </div>
          </div>
        </section>

        <AppointmentDashboard initialAppointments={appointments} />
      </div>
    </main>
  );
}
