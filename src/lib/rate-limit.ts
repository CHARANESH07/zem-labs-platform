import { config } from "./config";

// In-memory fixed-window rate limiter (dev/standalone default).
// NOTE: for multi-instance production, replace with Redis-backed limiting
// (the QUEUE_DRIVER=redis deployment does this — see DEPLOYMENT.md).
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds?: number;
};

export function rateLimit(
  key: string,
  limit = config.rateLimitGlobal,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  if (existing.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
    };
  }
  existing.count += 1;
  return { ok: true, remaining: limit - existing.count };
}

export function rateLimitHeaders(result: RateLimitResult) {
  const headers: Record<string, string> = {
    "x-ratelimit-remaining": String(result.remaining),
  };
  if (result.retryAfterSeconds !== undefined) {
    headers["retry-after"] = String(result.retryAfterSeconds);
  }
  return headers;
}
