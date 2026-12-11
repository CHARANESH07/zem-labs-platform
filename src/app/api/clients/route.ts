import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { isEmailLike, isGstinLike } from "@/lib/currency";

const createSchema = z.object({
  legalName: z.string().min(2, "Legal name is required"),
  companyName: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  billingAddress: z.string().optional().nullable(),
  contactName: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  gstin: z.string().optional().nullable(),
  authorizedRepresentative: z.string().optional().nullable(),
  designation: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.CLIENTS_READ);
    const q = req.nextUrl.searchParams;
    const search = q.get("q")?.trim() ?? "";
    const status = q.get("status") ?? undefined;

    const clients = await prisma.client.findMany({
      where: {
        organizationId: user.orgId,
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { legalName: { contains: search } },
                { email: { contains: search } },
                { phone: { contains: search } },
              ],
            }
          : {}),
      },
      include: { _count: { select: { projects: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    return json({ clients });
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.CLIENTS_CREATE);
    const input = await parseJson<unknown>(req);
    const parsed = createSchema.safeParse(input);
    if (!parsed.success) {
      throw AppError.validation("Invalid client data", parsed.error.flatten());
    }
    const d = parsed.data;

    if (d.email && !isEmailLike(d.email)) {
      throw AppError.validation("Email address is not valid");
    }
    if (d.gstin && d.gstin.trim() && !isGstinLike(d.gstin)) {
      throw AppError.validation("GSTIN format is not valid");
    }

    const client = await prisma.client.create({
      data: {
        organizationId: user.orgId,
        legalName: d.legalName,
        companyName: d.companyName ?? null,
        address: d.address ?? null,
        billingAddress: d.billingAddress ?? null,
        contactName: d.contactName ?? null,
        email: d.email ?? null,
        phone: d.phone ?? null,
        gstin: d.gstin ?? null,
        authorizedRepresentative: d.authorizedRepresentative ?? null,
        designation: d.designation ?? null,
        website: d.website ?? null,
        notes: d.notes ?? null,
        createdBy: user.userId,
        status: "ACTIVE",
      },
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "clients.create",
      resourceType: "client",
      resourceId: client.id,
      entity: { id: client.id, legalName: client.legalName },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ client }, 201);
  } catch (e) {
    return apiError(e);
  }
}
