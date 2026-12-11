import { prisma } from "./prisma";
import { config } from "./config";

export type AuditInput = {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  entity?: unknown;
  ip?: string | null;
  userAgent?: string | null;
};

/**
 * Structured audit logging. Never log passwords, tokens, secrets or payment
 * credentials. `entity` should be a non-sensitive JSON snapshot (before/after).
 */
export async function logAudit(input: AuditInput): Promise<void> {
  if (!config.auditLogEnabled) return;
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        entity: input.entity ? JSON.stringify(input.entity) : null,
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
      },
    });
  } catch (e) {
    // Audit must never break the primary operation.
    console.error("[audit] failed to write log", e);
  }
}
