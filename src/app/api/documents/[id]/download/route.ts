import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, json } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { AppError } from "@/lib/errors";
import { readPdfBuffer } from "@/server/storage";

const paramsSchema = z.object({ id: z.string().min(1) });

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.DOCUMENTS_DOWNLOAD);
    const { id } = paramsSchema.parse(await ctx.params);

    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) throw AppError.notFound("Document not found");

    // Resolve the project/client from the generation snapshot so access is
    // scoped to the user's organization.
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

    // Soft-deleted documents are no longer downloadable.
    if (doc.status === "CANCELLED") throw AppError.forbidden("This document has been cancelled");

    // No file was ever generated (e.g. a stale/failed job) — 404 rather than a 500.
    if (!doc.storagePath) throw AppError.notFound("PDF is not available yet. The generation job may still be running.");

    const buffer = await readPdfBuffer(doc.storagePath);
    const uint8 = new Uint8Array(buffer);

    return new Response(uint8, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${doc.documentType}-${doc.documentNumber}.pdf"`,
        "Content-Length": String(buffer.length),
      },
    });
  } catch (e) {
    return apiError(e);
  }
}