import type { Prisma } from "@prisma/client";
import { NUMBER_PREFIXES } from "./constants";
import { AppError } from "./errors";

/**
 * Database-backed document numbering — concurrency-safe.
 *
 * Uses a single atomic upsert with a counter increment (SQLite 3.35+ and
 * PostgreSQL both support ON CONFLICT ... DO UPDATE ... RETURNING), so two
 * concurrent allocations can never yield the same number.
 *
 * Format: PREFIX-YYYY-NNNN   (e.g. ZEM-INV-2026-0001)
 */
export async function allocateNumber(
  tx: Prisma.TransactionClient,
  documentType: keyof typeof NUMBER_PREFIXES
): Promise<string> {
  const prefix = NUMBER_PREFIXES[documentType];
  if (!prefix) throw AppError.badRequest(`No numbering scheme for ${documentType}`);

  const year = new Date().getFullYear();
  const name = `${documentType}:${year}`;
  const now = new Date();

  const rows = await tx.$queryRawUnsafe<
    Array<{ currentValue: number }>
  >(
    `INSERT INTO "Sequence" (id, name, prefix, year, "currentValue", "updatedAt")
     VALUES (?, ?, ?, ?, 1, ?)
     ON CONFLICT("name") DO UPDATE SET "currentValue" = "Sequence"."currentValue" + 1, "updatedAt" = ?
     RETURNING "currentValue"`,
    crypto.randomUUID(),
    name,
    prefix,
    year,
    now,
    now
  );

  const value = rows[0]?.currentValue ?? 1;
  return `${prefix}-${year}-${String(value).padStart(4, "0")}`;
}
