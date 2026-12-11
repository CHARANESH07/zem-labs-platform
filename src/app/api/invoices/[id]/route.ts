import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent, json } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";

const paramsSchema = z.object({ id: z.string().min(1) });

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.INVOICES_DELETE);
    const { id } = paramsSchema.parse(await ctx.params);

    const existing = await prisma.invoice.findFirst({
      where: { id, client: { organizationId: user.orgId } },
    });
    if (!existing) throw AppError.notFound("Invoice not found");

    // Soft-delete via status; keeps audit/financial history intact.
    const invoice = await prisma.invoice.update({
      where: { id },
      data: { status: "CANCELLED", version: { increment: 1 } },
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "invoices.cancel",
      resourceType: "invoice",
      resourceId: invoice.id,
      entity: { id: invoice.id, number: invoice.number },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ ok: true, id: invoice.id });
  } catch (e) {
    return apiError(e);
  }
}