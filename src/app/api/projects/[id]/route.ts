import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";

const paramsSchema = z.object({ id: z.string().min(1) });

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  status: z
    .enum(["DRAFT", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"])
    .optional(),
  objective: z.string().nullable().optional(),
  deliverables: z.string().nullable().optional(),
  featuresIncluded: z.string().nullable().optional(),
  featuresExcluded: z.string().nullable().optional(),
  technology: z.string().nullable().optional(),
  clientDependencies: z.string().nullable().optional(),
  milestones: z.string().nullable().optional(),
  acceptanceCriteria: z.string().nullable().optional(),
  revisionAllowance: z.string().nullable().optional(),
  supportPeriod: z.string().nullable().optional(),
  ipOwnership: z.string().nullable().optional(),
  thirdPartyCosts: z.string().nullable().optional(),
  paymentSchedule: z.string().nullable().optional(),
  cancellationTerms: z.string().nullable().optional(),
  specialTerms: z.string().nullable().optional(),
  sowRef: z.string().nullable().optional(),
  services: z
    .array(
      z.object({
        description: z.string().min(1),
        quantity: z.number().positive(),
        ratePaise: z.number().nonnegative(),
        serviceId: z.string().nullable().optional(),
      })
    )
    .optional(),
  version: z.number().int().optional(),
});

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.PROJECTS_READ);
    const { id } = paramsSchema.parse(await ctx.params);

    const project = await prisma.project.findFirst({
      where: { id, client: { organizationId: user.orgId } },
      include: {
        client: true,
        services: { include: { service: true }, orderBy: { sort: "asc" } },
        quotations: { orderBy: { createdAt: "desc" }, take: 20 },
        agreements: { orderBy: { createdAt: "desc" }, take: 20 },
        invoices: { orderBy: { createdAt: "desc" }, take: 20 },
        payments: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });
    if (!project) throw AppError.notFound("Project not found");
    return json({ project });
  } catch (e) {
    return apiError(e);
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.PROJECTS_UPDATE);
    const { id } = paramsSchema.parse(await ctx.params);
    const input = await parseJson<unknown>(req);
    const parsed = updateSchema.safeParse(input);
    if (!parsed.success) throw AppError.validation("Invalid project data", parsed.error.flatten());
    const d = parsed.data;

    const existing = await prisma.project.findFirst({
      where: { id, client: { organizationId: user.orgId } },
    });
    if (!existing) throw AppError.notFound("Project not found");

    if (d.version !== undefined && d.version !== existing.version) {
      throw AppError.conflict("This project was updated by someone else. Refresh and try again.", {
        expectedVersion: existing.version,
        providedVersion: d.version,
      });
    }

    const project = await prisma.$transaction(async (tx) => {
      const updated = await tx.project.update({
        where: { id },
        data: {
          name: d.name ?? existing.name,
          status: d.status ?? existing.status,
          objective: d.objective !== undefined ? d.objective : existing.objective,
          deliverables: d.deliverables !== undefined ? d.deliverables : existing.deliverables,
          featuresIncluded: d.featuresIncluded !== undefined ? d.featuresIncluded : existing.featuresIncluded,
          featuresExcluded: d.featuresExcluded !== undefined ? d.featuresExcluded : existing.featuresExcluded,
          technology: d.technology !== undefined ? d.technology : existing.technology,
          clientDependencies: d.clientDependencies !== undefined ? d.clientDependencies : existing.clientDependencies,
          milestones: d.milestones !== undefined ? d.milestones : existing.milestones,
          acceptanceCriteria: d.acceptanceCriteria !== undefined ? d.acceptanceCriteria : existing.acceptanceCriteria,
          revisionAllowance: d.revisionAllowance !== undefined ? d.revisionAllowance : existing.revisionAllowance,
          supportPeriod: d.supportPeriod !== undefined ? d.supportPeriod : existing.supportPeriod,
          ipOwnership: d.ipOwnership !== undefined ? d.ipOwnership : existing.ipOwnership,
          thirdPartyCosts: d.thirdPartyCosts !== undefined ? d.thirdPartyCosts : existing.thirdPartyCosts,
          paymentSchedule: d.paymentSchedule !== undefined ? d.paymentSchedule : existing.paymentSchedule,
          cancellationTerms: d.cancellationTerms !== undefined ? d.cancellationTerms : existing.cancellationTerms,
          specialTerms: d.specialTerms !== undefined ? d.specialTerms : existing.specialTerms,
          sowRef: d.sowRef !== undefined ? d.sowRef : existing.sowRef,
          version: { increment: 1 },
        },
      });

      // Replace line items (delete + recreate) when supplied.
      if (d.services) {
        await tx.projectService.deleteMany({ where: { projectId: id } });
        if (d.services.length) {
          await tx.projectService.createMany({
            data: d.services.map((s, i) => ({
              projectId: id,
              serviceId: s.serviceId ?? null,
              description: s.description,
              quantity: s.quantity,
              ratePaise: s.ratePaise,
              amountPaise: Math.round(s.quantity * s.ratePaise),
              sort: i,
            })),
          });
        }
      }

      return updated;
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "projects.update",
      resourceType: "project",
      resourceId: project.id,
      entity: { id: project.id, version: project.version },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ project });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.PROJECTS_DELETE);
    const { id } = paramsSchema.parse(await ctx.params);

    const existing = await prisma.project.findFirst({
      where: { id, client: { organizationId: user.orgId } },
    });
    if (!existing) throw AppError.notFound("Project not found");

    // Soft-delete via archive; hard deletes are not allowed once records exist.
    const project = await prisma.project.update({
      where: { id },
      data: { status: "ARCHIVED", version: { increment: 1 } },
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "projects.archive",
      resourceType: "project",
      resourceId: project.id,
      entity: { id: project.id, name: project.name },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ ok: true, id: project.id });
  } catch (e) {
    return apiError(e);
  }
}