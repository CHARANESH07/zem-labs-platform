import { NextResponse, type NextRequest } from "next/server";
import { AppError, isAppError } from "./errors";

export function json(data: unknown, status = 200, headers?: Record<string, string>) {
  return NextResponse.json(data, { status, headers });
}

export function apiError(e: unknown): NextResponse {
  if (isAppError(e)) {
    return json(
      { error: { code: e.code, message: e.message, details: e.details ?? undefined } },
      e.status
    );
  }
  console.error("[api] unhandled error", e);
  return json(
    { error: { code: "INTERNAL", message: "An unexpected error occurred" } },
    500
  );
}

export async function parseJson<T>(req: NextRequest): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw AppError.badRequest("Invalid JSON body");
  }
}

export function getIp(req: NextRequest): string | null {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip");
}

export function getUserAgent(req: NextRequest): string | null {
  return req.headers.get("user-agent");
}
