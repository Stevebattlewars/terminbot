import { getAppointmentRepository } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { sendTelegramReminder } from "@/lib/services/telegram";

export type ReminderRunResult = {
  checkedAt: string;
  dueCount: number;
  sentCount: number;
  failed: Array<{
    appointmentId: string;
    error: string;
  }>;
};

export async function runReminderScan(now = new Date()): Promise<ReminderRunResult> {
  const env = getEnv();
  const repository = getAppointmentRepository();
  const windowEnd = new Date(now.getTime() + 30 * 60 * 1000);
  const dueAppointments = await repository.findDueForReminder(now, windowEnd);
  const failed: ReminderRunResult["failed"] = [];
  let sentCount = 0;

  for (const appointment of dueAppointments) {
    try {
      await sendTelegramReminder(appointment, {
        botToken: env.TELEGRAM_BOT_TOKEN,
        chatId: env.TELEGRAM_REMINDER_GROUP_ID,
      });
      await repository.markReminderSent(appointment.id);
      sentCount += 1;
    } catch (error) {
      failed.push({
        appointmentId: appointment.id,
        error: error instanceof Error ? error.message : "Unknown reminder error",
      });
    }
  }

  return {
    checkedAt: now.toISOString(),
    dueCount: dueAppointments.length,
    sentCount,
    failed,
  };
}
