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
    const user = await requirePermissionOrThrow(PERMISSIONS.DOCUMENTS_DELETE);
    const { id } = paramsSchema.parse(await ctx.params);

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) throw AppError.notFound("Document not found");

    // Scope to organization via the generation snapshot (same as download route).
    let projectId = "";
    try {
      projectId = (JSON.parse(doc.data ?? "{}") as { projectId?: string }).projectId ?? "";
    } catch {
      // ignore malformed snapshot
    }

    let inOrg = false;
    if (projectId) {
      const project = await prisma.project.findFirst({
        where: { id: projectId, client: { organizationId: user.orgId } },
        select: { id: true },
      });
      inOrg = Boolean(project);
    }
    if (!inOrg) {
      const creator = await prisma.user.findUnique({
        where: { id: doc.createdBy ?? "" },
        select: { organizationId: true },
      });
      inOrg = creator?.organizationId === user.orgId;
    }
    if (!inOrg) throw AppError.forbidden("You do not have access to this document");

    // Soft-delete: mark CANCELLED so it drops out of active views and download.
    const updated = await prisma.document.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "documents.cancel",
      resourceType: "document",
      resourceId: updated.id,
      entity: { id: updated.id, documentType: updated.documentType, documentNumber: updated.documentNumber },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ ok: true, id: updated.id });
  } catch (e) {
    return apiError(e);
  }
}