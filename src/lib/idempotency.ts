import { createHash } from "node:crypto";
import { prisma } from "./prisma";
import { AppError } from "./errors";

export type IdempotencyInput<T> = {
  key: string;
  userId: string;
  scope: string;
  payload: unknown;
  ttlMs?: number;
};

export type IdempotencyResult<T> = {
  data: T;
  reused: boolean;
};

/**
 * Idempotent execution: duplicate requests (double-click, network retry) return
 * the original result instead of creating duplicate records.
 *
 * - First call: key row IN_PROGRESS, runs `run`, stores response on success.
 * - Concurrent duplicate: 409 CONFLICT (operation still in flight).
 * - Retry after success: returns stored response (reused).
 * - Failed/expired: allowed to run again.
 */
export async function withIdempotency<T>(
  input: IdempotencyInput<T>,
  run: () => Promise<T>
): Promise<IdempotencyResult<T>> {
  const ttlMs = input.ttlMs ?? 24 * 3600 * 1000;
  const requestHash = createHash("sha256")
    .update(JSON.stringify(input.payload))
    .digest("hex");

  // Attempt to claim the key. Two concurrent requests may pass the find below
  // before either inserts, so on a P2002 unique violation we re-read the winner's
  // row and follow the same SUCCESS / IN_PROGRESS handling instead of 500ing.
  let claimed = false;
  while (!claimed) {
    const existing = await prisma.idempotencyKey.findUnique({
      where: { key: input.key },
    });

    if (existing) {
      if (existing.status === "SUCCESS") {
        if (existing.requestHash !== requestHash) {
          throw AppError.conflict(
            "Idempotency key reused with a different request payload"
          );
        }
        return { data: existing.response ? JSON.parse(existing.response) : null, reused: true };
      }
      if (existing.status === "IN_PROGRESS") {
        throw AppError.conflict("This operation is already in progress.");
      }
      // FAILED or expired → clear and allow retry.
      await prisma.idempotencyKey.delete({ where: { key: input.key } });
      continue;
    }

    try {
      await prisma.idempotencyKey.create({
        data: {
          key: input.key,
          userId: input.userId,
          scope: input.scope,
          requestHash,
          status: "IN_PROGRESS",
          expiresAt: new Date(Date.now() + ttlMs),
        },
      });
      claimed = true;
    } catch (e) {
      if ((e as { code?: string })?.code !== "P2002") throw e;
      // Lost the race — loop and re-read the row that won.
    }
  }

  try {
    const data = await run();
    const response = JSON.stringify(data);
    await prisma.idempotencyKey.update({
      where: { key: input.key },
      data: { status: "SUCCESS", response, resourceId: (data as { id?: string })?.id ?? null },
    });
    return { data, reused: false };
  } catch (e) {
    await prisma.idempotencyKey
      .update({
        where: { key: input.key },
        data: { status: "FAILED" },
      })
      .catch(() => undefined);
    throw e;
  }
}

export function makeIdempotencyKey(scope: string, userId: string, payload: unknown): string {
  const hash = createHash("sha256")
    .update(JSON.stringify({ scope, userId, payload }))
    .digest("hex")
    .slice(0, 24);
  return `${scope}:${hash}`;
}
