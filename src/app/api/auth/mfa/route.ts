import { NextRequest } from "next/server";
import { z } from "zod";
import { completeMfa } from "@/lib/auth-service";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import {
  clearMfaChallengeCookie,
  readMfaChallenge,
  setSessionCookie,
} from "@/lib/session";
import { logAudit } from "@/lib/audit";

const bodySchema = z.object({
  token: z.string().min(6).max(6, "The code must be 6 digits"),
});

export async function GET() {
  const challenge = await readMfaChallenge();
  return json({ hasChallenge: Boolean(challenge) });
}

export async function POST(req: NextRequest) {
  try {
    const input = await parseJson<unknown>(req);
    const parsed = bodySchema.safeParse(input);
    if (!parsed.success) {
      return json(
        { error: { code: "VALIDATION", message: "Enter a valid 6-digit code" } },
        422
      );
    }

    const challengeToken = await readMfaChallenge();
    if (!challengeToken) {
      return json(
        { error: { code: "UNAUTHORIZED", message: "No pending verification. Please sign in again." } },
        401
      );
    }

    const sessionToken = await completeMfa(challengeToken, parsed.data.token);
    await setSessionCookie(sessionToken, false);
    await clearMfaChallengeCookie();

    await logAudit({
      action: "auth.mfa.verify",
      resourceType: "session",
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });
    return json({ ok: true });
  } catch (e) {
    return apiError(e);
  }
}
