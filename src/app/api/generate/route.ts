import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { allocateNumber } from "@/lib/numbers";
import { withIdempotency, makeIdempotencyKey } from "@/lib/idempotency";
import { logAudit } from "@/lib/audit";
import { config } from "@/lib/config";
import { AppError } from "@/lib/errors";
import { generateDocumentJob } from "@/server/jobs/pdf-queue";
import { computeTaxPaise } from "@/lib/tax";

// A cold Chromium start plus rendering can take a while; Hobby allows 300s
// with Fluid compute, so leave generous headroom for cold starts.
export const maxDuration = 300;

const TYPE_PREFIX: Record<string, string> = {
  quotation: "QUOTATION",
  agreement: "AGREEMENT",
  lawyer: "AGREEMENT",
  sow: "SOW",
  invoice: "INVOICE",
  receipt: "RECEIPT",
  pack: "PACK",
};

const bodySchema = z.object({
  projectId: z.string().min(1),
  clientId: z.string().min(1),
  documentType: z.enum(["quotation", "agreement", "lawyer", "sow", "invoice", "receipt", "pack"]),
  idempotencyKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.DOCUMENTS_GENERATE);
    const input = await parseJson<unknown>(req);
    const parsed = bodySchema.safeParse(input);
    if (!parsed.success) throw AppError.validation("Invalid request", parsed.error.flatten());
    const { projectId, clientId, documentType, idempotencyKey } = parsed.data;

    // Verify project and client belong to org
    const [project, client] = await Promise.all([
      prisma.project.findFirst({ where: { id: projectId, client: { organizationId: user.orgId } }, include: { client: true, services: { include: { service: true }, orderBy: { sort: "asc" } } } }),
      prisma.client.findFirst({ where: { id: clientId, organizationId: user.orgId } }),
    ]);
    if (!project) throw AppError.notFound("Project not found");
    if (!client) throw AppError.notFound("Client not found");
    if (project.clientId !== client.id) throw AppError.badRequest("Client does not match project");

    const prefix = TYPE_PREFIX[documentType];
    if (!prefix) throw AppError.badRequest("Unknown document type");

    // Idempotency: client-provided key or auto-generated from inputs
    const key = idempotencyKey ?? makeIdempotencyKey(`generate:${documentType}`, user.userId, { projectId, clientId });

    const result = await withIdempotency(
      { key, userId: user.userId, scope: `generate:${documentType}`, payload: { projectId, clientId, documentType } },
      async () => {
        const { number, businessRecord } = await prisma.$transaction(async (tx) => {
          const number = await allocateNumber(tx, prefix);

          const created = await createBusinessRecord(tx, {
            documentType,
            number,
            project,
            client,
            userId: user.userId,
          });

          return { number, businessRecord: created };
        });

        // Create document record (status GENERATED)
        const doc = await prisma.document.create({
          data: {
            documentType: documentType.toUpperCase(),
            documentNumber: number,
            version: 1,
            templateVersion: "1.0",
            status: "GENERATED",
            storagePath: "",
            checksum: "",
            data: JSON.stringify({
              projectId,
              clientId,
              documentType,
              number,
              generatedBy: user.userId,
              businessRecordId: businessRecord?.id ?? null,
              businessRecordType: businessRecord?.type ?? null,
            }),
            createdBy: user.userId,
          },
        });

        // Enqueue PDF generation job
        const job = await generateDocumentJob({
          documentId: doc.id,
          documentType,
          projectId,
          clientId,
          number,
        });

        await logAudit({
          actorId: user.userId,
          actorRole: user.role,
          action: "documents.generate",
          resourceType: "document",
          resourceId: doc.id,
          entity: { documentType, number, projectId, clientId },
          ip: getIp(req),
          userAgent: getUserAgent(req),
        });

        return { documentId: doc.id, documentNumber: number, jobId: job.id };
      }
    );

    return json(result, 202);
  } catch (e) {
    return apiError(e);
  }
}

type PrismaTx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

// Maps a generated document onto its commercial record (Quotation, Agreement,
// Sow or Invoice) so the Quotations/Invoices/Documents list pages populate.
// Returns null for types that have no business record of their own (receipts
// are created by the payments flow; packs are a bundled download).
async function createBusinessRecord(
  tx: PrismaTx,
  args: {
    documentType: string;
    number: string;
    project: { id: string; clientId: string; paymentSchedule: string | null; services: { description: string; quantity: number; ratePaise: number; amountPaise: number; sort: number }[] };
    client: { id: string; organizationId: string };
    userId: string;
  }
) {
  const { documentType, number, project, client, userId } = args;
  const company = await prisma.company.findUnique({ where: { organizationId: client.organizationId } });
  const subtotalPaise = project.services.reduce((sum, s) => sum + s.amountPaise, 0);
  const taxPaise = computeTaxPaise(subtotalPaise, company?.gstin);
  const items = project.services.map((s, i) => ({
    description: s.description,
    quantity: s.quantity,
    ratePaise: s.ratePaise,
    amountPaise: s.amountPaise,
    sort: s.sort || i,
  }));

  if (documentType === "quotation") {
    const quotation = await tx.quotation.create({
      data: {
        number,
        clientId: client.id,
        projectId: project.id,
        quotationDate: new Date(),
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        subtotalPaise,
        taxPaise,
        totalPaise: subtotalPaise + taxPaise,
        paymentTerms: project.paymentSchedule,
        status: "SUBMITTED",
        createdBy: userId,
      },
    });
    if (items.length) await tx.quotationItem.createMany({ data: items.map((i) => ({ ...i, quotationId: quotation.id })) });
    return { id: quotation.id, type: "QUOTATION" };
  }

  if (documentType === "agreement" || documentType === "lawyer") {
    return tx.agreement
      .create({
        data: {
          number,
          clientId: client.id,
          projectId: project.id,
          effectiveDate: new Date(),
          status: "SUBMITTED",
          createdBy: userId,
        },
      })
      .then((r) => ({ id: r.id, type: "AGREEMENT" }));
  }

  if (documentType === "sow") {
    return tx.sow
      .create({
        data: {
          number,
          projectId: project.id,
          agreementId: null,
          status: "SUBMITTED",
          createdBy: userId,
        },
      })
      .then((r) => ({ id: r.id, type: "SOW" }));
  }

  if (documentType === "invoice") {
    const [quotationRef, agreementRef] = await Promise.all([
      prisma.quotation.findFirst({ where: { projectId: project.id, clientId: client.id }, orderBy: { createdAt: "desc" } }),
      prisma.agreement.findFirst({ where: { projectId: project.id, clientId: client.id }, orderBy: { createdAt: "desc" } }),
    ]);
    const invoice = await tx.invoice.create({
      data: {
        number,
        clientId: client.id,
        projectId: project.id,
        quotationId: quotationRef?.id ?? null,
        agreementId: agreementRef?.id ?? null,
        invoiceDate: new Date(),
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        subtotalPaise,
        taxPaise,
        grandTotalPaise: subtotalPaise + taxPaise,
        paymentDetails: JSON.stringify({
          accountName: company?.bankAccountName ?? "",
          bankName: company?.bankName ?? "",
          accountNumber: company?.bankAccountNumber ?? "",
          ifsc: company?.bankIfsc ?? "",
          upi: company?.bankUpi ?? "",
        }),
        status: "SUBMITTED",
        createdBy: userId,
      },
    });
    if (items.length) await tx.invoiceItem.createMany({ data: items.map((i) => ({ ...i, invoiceId: invoice.id })) });
    return { id: invoice.id, type: "INVOICE" };
  }

  return null;
}