import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, json } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";

const paramsSchema = z.object({ id: z.string().min(1) });

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.DOCUMENTS_READ);
    const { id } = paramsSchema.parse(await ctx.params);

    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return json({ error: { code: "NOT_FOUND", message: "Job not found" } }, 404);

    // Optionally verify job belongs to user's org (payload contains projectId)
    const payload = job.payload ? JSON.parse(job.payload) : {};
    if (payload.projectId) {
      const project = await prisma.project.findFirst({
        where: { id: payload.projectId, client: { organizationId: user.orgId } },
      });
      if (!project) return json({ error: { code: "FORBIDDEN", message: "Access denied" } }, 403);
    }

    return json({ job });
  } catch (e) {
    return apiError(e);
  }
}