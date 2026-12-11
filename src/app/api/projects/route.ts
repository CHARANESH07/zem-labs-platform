import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";

const createSchema = z.object({
  clientId: z.string().min(1, "Client is required"),
  name: z.string().min(2, "Project name is required"),
  objective: z.string().optional().nullable(),
  deliverables: z.string().optional().nullable(),
  featuresIncluded: z.string().optional().nullable(),
  featuresExcluded: z.string().optional().nullable(),
  technology: z.string().optional().nullable(),
  clientDependencies: z.string().optional().nullable(),
  milestones: z.string().optional().nullable(),
  acceptanceCriteria: z.string().optional().nullable(),
  revisionAllowance: z.string().optional().nullable(),
  supportPeriod: z.string().optional().nullable(),
  ipOwnership: z.string().optional().nullable(),
  thirdPartyCosts: z.string().optional().nullable(),
  paymentSchedule: z.string().optional().nullable(),
  cancellationTerms: z.string().optional().nullable(),
  specialTerms: z.string().optional().nullable(),
  sowRef: z.string().optional().nullable(),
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
});

export async function GET(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.PROJECTS_READ);
    const q = req.nextUrl.searchParams;
    const search = q.get("q")?.trim() ?? "";
    const status = q.get("status") ?? undefined;
    const clientId = q.get("clientId") ?? undefined;

    const projects = await prisma.project.findMany({
      where: {
        client: { organizationId: user.orgId },
        ...(status ? { status } : {}),
        ...(clientId ? { clientId } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search } },
                { sowRef: { contains: search } },
                { client: { legalName: { contains: search } } },
              ],
            }
          : {}),
      },
      include: {
        client: { select: { id: true, legalName: true } },
        services: { orderBy: { sort: "asc" } },
        _count: { select: { quotations: true, invoices: true, payments: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    });

    return json({ projects });
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.PROJECTS_CREATE);
    const input = await parseJson<unknown>(req);
    const parsed = createSchema.safeParse(input);
    if (!parsed.success) {
      throw AppError.validation("Invalid project data", parsed.error.flatten());
    }
    const d = parsed.data;

    const client = await prisma.client.findFirst({
      where: { id: d.clientId, organizationId: user.orgId },
    });
    if (!client) throw AppError.badRequest("Client not found in your organization");

    const project = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          clientId: d.clientId,
          name: d.name,
          status: "DRAFT",
          objective: d.objective ?? null,
          deliverables: d.deliverables ?? null,
          featuresIncluded: d.featuresIncluded ?? null,
          featuresExcluded: d.featuresExcluded ?? null,
          technology: d.technology ?? null,
          clientDependencies: d.clientDependencies ?? null,
          milestones: d.milestones ?? null,
          acceptanceCriteria: d.acceptanceCriteria ?? null,
          revisionAllowance: d.revisionAllowance ?? null,
          supportPeriod: d.supportPeriod ?? null,
          ipOwnership: d.ipOwnership ?? null,
          thirdPartyCosts: d.thirdPartyCosts ?? null,
          paymentSchedule: d.paymentSchedule ?? null,
          cancellationTerms: d.cancellationTerms ?? null,
          specialTerms: d.specialTerms ?? null,
          sowRef: d.sowRef ?? null,
          createdBy: user.userId,
        },
      });

      if (d.services?.length) {
        for (const [i, s] of d.services.entries()) {
          await tx.projectService.create({
            data: {
              projectId: created.id,
              serviceId: s.serviceId ?? null,
              description: s.description,
              quantity: s.quantity,
              ratePaise: s.ratePaise,
              amountPaise: Math.round(s.quantity * s.ratePaise),
              sort: i,
            },
          });
        }
      }

      return created;
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "projects.create",
      resourceType: "project",
      resourceId: project.id,
      entity: { id: project.id, name: project.name, clientId: project.clientId },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ project }, 201);
  } catch (e) {
    return apiError(e);
  }
}