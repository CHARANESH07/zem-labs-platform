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
    const user = await requirePermissionOrThrow(PERMISSIONS.QUOTATIONS_DELETE);
    const { id } = paramsSchema.parse(await ctx.params);

    const existing = await prisma.quotation.findFirst({
      where: { id, client: { organizationId: user.orgId } },
    });
    if (!existing) throw AppError.notFound("Quotation not found");

    // Soft-delete via status; keeps audit/financial history intact.
    const quotation = await prisma.quotation.update({
      where: { id },
      data: { status: "CANCELLED", version: { increment: 1 } },
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "quotations.cancel",
      resourceType: "quotation",
      resourceId: quotation.id,
      entity: { id: quotation.id, number: quotation.number },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ ok: true, id: quotation.id });
  } catch (e) {
    return apiError(e);
  }
}