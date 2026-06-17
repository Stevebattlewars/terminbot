import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { runReminderScan } from "@/lib/services/reminders";
import { jsonError, unknownError } from "@/lib/utils/api";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const env = getEnv();

    if (!isValidCronRequest(request, env.CRON_SECRET)) {
      return jsonError("Invalid cron secret", 401);
    }

    const result = await runReminderScan();

    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return unknownError(error, "Reminder cron failed");
  }
}

function isValidCronRequest(request: Request, secret: string): boolean {
  const authorization = request.headers.get("authorization");
  const headerSecret = request.headers.get("x-cron-secret");
  const url = new URL(request.url);
  const querySecret = url.searchParams.get("secret");

  return authorization === `Bearer ${secret}` || headerSecret === secret || querySecret === secret;
}
