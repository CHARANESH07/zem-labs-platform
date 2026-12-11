import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";

const companySchema = z.object({
  name: z.string().min(1, "Company name is required"),
  legalName: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  gstin: z.string().optional().nullable(),
  tagline: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  logoPath: z.string().optional().nullable(),
  bankAccountName: z.string().optional().nullable(),
  bankName: z.string().optional().nullable(),
  bankAccountNumber: z.string().optional().nullable(),
  bankIfsc: z.string().optional().nullable(),
  bankUpi: z.string().optional().nullable(),
  authorizedSignatory: z.string().optional().nullable(),
  authorizedDesignation: z.string().optional().nullable(),
  signatureDate: z.string().optional().nullable(),
});

async function loadCompany(organizationId: string) {
  const company = await prisma.company.findUnique({ where: { organizationId } });
  if (!company) throw AppError.notFound("Company profile not configured for this organization");
  return company;
}

export async function GET() {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.ORGANIZATION_MANAGE);
    const company = await loadCompany(user.orgId);
    return json({ company });
  } catch (e) {
    return apiError(e);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.ORGANIZATION_MANAGE);
    const input = await parseJson<unknown>(req);
    const parsed = companySchema.safeParse(input);
    if (!parsed.success) {
      throw AppError.validation("Invalid company data", parsed.error.flatten());
    }
    const d = parsed.data;

    const existing = await prisma.company.findUnique({ where: { organizationId: user.orgId } });
    if (!existing) throw AppError.notFound("Company profile not configured for this organization");

    const company = await prisma.company.update({
      where: { id: existing.id },
      data: d,
    });

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "organization.company.update",
      resourceType: "company",
      resourceId: company.id,
      entity: { id: company.id, name: company.name, gstin: company.gstin },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ company });
  } catch (e) {
    return apiError(e);
  }
}