import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export function validationError(error: ZodError) {
  return jsonError(error.issues.map((issue) => issue.message).join(", "), 422);
}

export function unknownError(error: unknown, fallback = "Internal server error") {
  return jsonError(error instanceof Error ? error.message : fallback, 500);
}
