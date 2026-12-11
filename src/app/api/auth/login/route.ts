import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticateCredentials } from "@/lib/auth-service";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import { setMfaChallengeCookie, setSessionCookie } from "@/lib/session";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { logAudit } from "@/lib/audit";
import { config } from "@/lib/config";
import { AppError } from "@/lib/errors";

const bodySchema = z.object({
  email: z.string().email("Enter a valid email address").or(z.string().min(3)),
  password: z.string().min(1, "Password is required"),
  remember: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  const ip = getIp(req) ?? "unknown";
  const limiter = rateLimit(`auth:${ip}`, config.rateLimitAuth);
  if (!limiter.ok) {
    return json(
      { error: { code: "RATE_LIMITED", message: "Too many sign-in attempts. Try again shortly." } },
      429,
      rateLimitHeaders(limiter)
    );
  }

  try {
    const input = await parseJson<unknown>(req);
    const parsed = bodySchema.safeParse(input);
    if (!parsed.success) {
      throw AppError.validation("Invalid login data", parsed.error.flatten());
    }
    const { email, password, remember } = parsed.data;

    const result = await authenticateCredentials(email, password, remember);

    if (result.requiresMfa) {
      await setMfaChallengeCookie(result.challengeToken);
      await logAudit({
        action: "auth.mfa.challenge",
        resourceType: "user",
        resourceId: result.user.id,
        actorId: result.user.id,
        ip,
        userAgent: getUserAgent(req),
      });
      return json({ requiresMfa: true, user: result.user }, 200, rateLimitHeaders(limiter));
    }

    await setSessionCookie(result.sessionToken, remember);
    await logAudit({
      action: "auth.signin",
      resourceType: "user",
      resourceId: result.user.id,
      actorId: result.user.id,
      ip,
      userAgent: getUserAgent(req),
    });
    return json({ requiresMfa: false, user: result.user }, 200, rateLimitHeaders(limiter));
  } catch (e) {
    return apiError(e);
  }
}
