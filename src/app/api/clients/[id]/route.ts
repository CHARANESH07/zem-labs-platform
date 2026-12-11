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
  legalName: z.string().min(2).optional(),
  companyName: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  billingAddress: z.string().nullable().optional(),
  contactName: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  gstin: z.string().nullable().optional(),
  authorizedRepresentative: z.string().nullable().optional(),
  designation: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
  version: z.number().int().optional(),
});

async function getScopedClient(orgId: string, id: string) {
  const client = await prisma.client.findFirst({
    where: { id, organizationId: orgId },
    include: {
      contacts: { orderBy: { isPrimary: "desc" } },
      _count: { select: { projects: true, quotations: true, invoices: true } },
    },
  });
  return client;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.CLIENTS_READ);
    const { id } = paramsSchema.parse(await ctx.params);
    const client = await getScopedClient(user.orgId, id);
    if (!client) throw AppError.notFound("Client not found");
    return json({ client });
  } catch (e) {
    return apiError(e);
  }
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.CLIENTS_UPDATE);
    const { id } = paramsSchema.parse(await ctx.params);
    const input = await parseJson<unknown>(req);
    const parsed = updateSchema.safeParse(input);
    if (!parsed.success) {
      throw AppError.validation("Invalid client data", parsed.error.flatten());
    }
    const d = parsed.data;

    const existing = await prisma.client.findFirst({
      where: { id, organizationId: user.orgId },
    });
    if (!existing) throw AppError.notFound("Client not found");

    // Optimistic locking: reject stale writes.
    if (d.version !== undefined && d.version !== existing.version) {
      throw AppError.conflict(
        "This client was updated by someone else. Refresh and try again.",
        { expectedVersion: existing.version, providedVersion: d.version }
      );
    }

    const client = await prisma.client.update({
      where: { id },
      data: {
        legalName: d.legalName ?? existing.legalName,
        companyName: d.companyName !== undefined ? d.companyName : existing.companyName,
        address: d.address !== undefined ? d.address : existing.address,
        billingAddress: d.billingAddress !== undefined ? d.billingAddress : existing.billingAddress,
        contactName: d.contactName !== undefined ? d.contactName : existing.contactName,
        email: d.email !== undefined ? d.email : existing.email,
        phone: d.phone !== undefined ? d.phone : existing.phone,
        gstin: d.gstin !== undefined ? d.gstin : existing.gstin,
        authorizedRepresentative:
          d.authorizedRepresentative !== undefined ? d.authorizedRepresentative : existing.authorizedRepresentative,
        designation: d.designation !== undefined ? d.designation : existing.designation,
        website: d.website !== undefined ? d.website : existing.website,
        notes: d.notes !== undefined ? d.notes : existing.notes,
        status: d.status ?? existing.status,
        version: { increment: 1 },
      },
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "clients.update",
      resourceType: "client",
      resourceId: client.id,
      entity: { id: client.id, version: client.version },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ client });
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.CLIENTS_DELETE);
    const { id } = paramsSchema.parse(await ctx.params);

    const existing = await prisma.client.findFirst({
      where: { id, organizationId: user.orgId },
    });
    if (!existing) throw AppError.notFound("Client not found");

    // Soft-delete via archive; hard deletes are not allowed once records exist.
    const client = await prisma.client.update({
      where: { id },
      data: { status: "ARCHIVED", version: { increment: 1 } },
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "clients.archive",
      resourceType: "client",
      resourceId: client.id,
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ ok: true, id: client.id });
  } catch (e) {
    return apiError(e);
  }
}
