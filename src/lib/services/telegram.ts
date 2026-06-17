import type { Appointment } from "@/lib/types";
import { formatGermanTime } from "@/lib/utils/date";

export type TelegramUpdate = {
  message?: {
    message_id: number;
    text?: string;
    chat: {
      id: number | string;
      title?: string;
      type: string;
    };
  };
};

type SendMessageResponse = {
  ok: boolean;
  description?: string;
};

export function isValidTelegramSecret(request: Request, expectedSecret: string): boolean {
  return request.headers.get("x-telegram-bot-api-secret-token") === expectedSecret;
}

export function isSourceGroup(update: TelegramUpdate, expectedGroupId: string): boolean {
  const chatId = update.message?.chat.id;
  return chatId !== undefined && String(chatId) === expectedGroupId;
}

export async function sendTelegramReminder(
  appointment: Appointment,
  options: {
    botToken: string;
    chatId: string;
  },
): Promise<void> {
  const message = buildReminderMessage(appointment);
  await sendTelegramMessage({
    botToken: options.botToken,
    chatId: options.chatId,
    text: message,
  });
}

export async function sendTelegramMessage({
  botToken,
  chatId,
  text,
}: {
  botToken: string;
  chatId: string;
  text: string;
}): Promise<void> {
  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    }),
  });

  const payload = (await response.json()) as SendMessageResponse;

  if (!response.ok || !payload.ok) {
    throw new Error(payload.description ?? "Telegram message could not be sent");
  }
}

export function buildReminderMessage(appointment: Appointment): string {
  return [
    "🔔 TERMIN IN 30 MINUTEN",
    "",
    `Name: ${appointment.name}`,
    "",
    `Agent: ${appointment.agent}`,
    "",
    `Telefon: ${appointment.phone ?? "-"}`,
    "",
    `Zeit: ${formatGermanTime(appointment.appointmentDate)} Uhr`,
    "",
    "Kommentar:",
    appointment.comment ?? "-",
  ].join("\n");
}
