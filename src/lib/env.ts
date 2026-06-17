import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().optional(),
  STORAGE_DRIVER: z.enum(["postgres", "json"]).optional(),
  TELEGRAM_BOT_TOKEN: z.string().min(1),
  TELEGRAM_SOURCE_GROUP_ID: z.string().min(1),
  TELEGRAM_REMINDER_GROUP_ID: z.string().min(1),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(1),
  GOOGLE_CLIENT_EMAIL: z.string().email(),
  GOOGLE_PRIVATE_KEY: z.string().min(1),
  GOOGLE_CALENDAR_ID: z.string().min(1),
  CRON_SECRET: z.string().min(1),
});

export type ServerEnv = z.infer<typeof envSchema>;

export function getEnv(): ServerEnv {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join(", ");

    throw new Error(`Invalid environment configuration: ${details}`);
  }

  return parsed.data;
}

export function normalizeGooglePrivateKey(key: string): string {
  return key.replace(/\\n/g, "\n");
}
