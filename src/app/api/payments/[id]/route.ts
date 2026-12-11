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
    const user = await requirePermissionOrThrow(PERMISSIONS.PAYMENTS_DELETE);
    const { id } = paramsSchema.parse(await ctx.params);

    const existing = await prisma.payment.findFirst({
      where: { id, client: { organizationId: user.orgId } },
    });
    if (!existing) throw AppError.notFound("Payment not found");

    // Soft-delete via status; keeps financial history intact.
    const payment = await prisma.payment.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "payments.cancel",
      resourceType: "payment",
      resourceId: payment.id,
      entity: { id: payment.id, amountPaise: payment.amountPaise, utr: payment.utr },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ ok: true, id: payment.id });
  } catch (e) {
    return apiError(e);
  }
}