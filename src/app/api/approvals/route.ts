import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";

const actionSchema = z.object({
  resourceType: z.enum(["quotation", "agreement", "invoice"]),
  id: z.string().min(1),
  action: z.enum(["approve", "reject"]),
  note: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.APPROVAL_REVIEW);
    const input = await parseJson<unknown>(req);
    const parsed = actionSchema.safeParse(input);
    if (!parsed.success) throw AppError.validation("Invalid approval request", parsed.error.flatten());
    const { resourceType, id, action, note } = parsed.data;

    const where = { id, client: { organizationId: user.orgId } };

    let updated: { id: string; number: string; status: string } | null = null;

    if (resourceType === "quotation") {
      const existing = await prisma.quotation.findFirst({ where });
      if (!existing) throw AppError.notFound("Quotation not found");
      updated = await prisma.quotation.update({
        where: { id },
        data: {
          status: action === "approve" ? "APPROVED" : "REJECTED",
          approvedBy: user.userId,
          approvedAt: new Date(),
          version: { increment: 1 },
        },
        select: { id: true, number: true, status: true },
      });
    } else if (resourceType === "agreement") {
      const existing = await prisma.agreement.findFirst({ where });
      if (!existing) throw AppError.notFound("Agreement not found");
      updated = await prisma.agreement.update({
        where: { id },
        data: {
          status: action === "approve" ? "APPROVED" : "REJECTED",
          approvedBy: user.userId,
          approvedAt: new Date(),
          version: { increment: 1 },
        },
        select: { id: true, number: true, status: true },
      });
    } else {
      const existing = await prisma.invoice.findFirst({ where });
      if (!existing) throw AppError.notFound("Invoice not found");
      updated = await prisma.invoice.update({
        where: { id },
        data: {
          status: action === "approve" ? "APPROVED" : "REJECTED",
          approvedBy: user.userId,
          approvedAt: new Date(),
          version: { increment: 1 },
        },
        select: { id: true, number: true, status: true },
      });
    }

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: `approvals.${action}`,
      resourceType,
      resourceId: id,
      entity: { number: updated?.number, note: note ?? null },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ ok: true, resource: updated });
  } catch (e) {
    return apiError(e);
  }
}