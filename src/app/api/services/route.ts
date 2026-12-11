import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";

const createSchema = z.object({
  name: z.string().min(2, "Service name is required"),
  categoryId: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  unit: z.string().nullable().optional(),
  defaultRatePaise: z.number().nonnegative().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.PROJECTS_READ);
    const services = await prisma.service.findMany({
      where: { organizationId: user.orgId },
      include: { category: true },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });
    const categories = await prisma.serviceCategory.findMany({
      where: { organizationId: user.orgId },
      include: { _count: { select: { services: true } } },
      orderBy: { name: "asc" },
    });
    return json({ services, categories });
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.SERVICES_MANAGE);
    const input = await parseJson<unknown>(req);
    const parsed = createSchema.safeParse(input);
    if (!parsed.success) throw AppError.validation("Invalid service data", parsed.error.flatten());
    const d = parsed.data;

    const service = await prisma.service.create({
      data: {
        organizationId: user.orgId,
        name: d.name,
        categoryId: d.categoryId ?? null,
        description: d.description ?? null,
        unit: d.unit ?? null,
        defaultRatePaise: d.defaultRatePaise ?? 0,
        isActive: true,
      },
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "services.create",
      resourceType: "service",
      resourceId: service.id,
      entity: { id: service.id, name: service.name },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ service }, 201);
  } catch (e) {
    return apiError(e);
  }
}