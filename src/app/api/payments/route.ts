import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent, json, parseJson } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { allocateNumber } from "@/lib/numbers";
import { withIdempotency } from "@/lib/idempotency";
import { numberToWordsInr } from "@/lib/currency";

const createSchema = z.object({
  clientId: z.string().min(1, "Client is required"),
  projectId: z.string().optional().nullable(),
  invoiceId: z.string().optional().nullable(),
  amountPaise: z.number().nonnegative().min(1, "Amount must be greater than zero"),
  method: z.enum(["BANK_TRANSFER", "UPI", "CHEQUE", "CASH", "OTHER"]),
  utr: z.string().optional().nullable(),
  paymentDate: z.string().optional().nullable(),
  idempotencyKey: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.FINANCIAL_READ);
    const payments = await prisma.payment.findMany({
      where: { client: { organizationId: user.orgId } },
      include: {
        client: { select: { legalName: true } },
        project: { select: { name: true } },
        invoice: { select: { number: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return json({ payments });
  } catch (e) {
    return apiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.PAYMENTS_WRITE);
    const input = await parseJson<unknown>(req);
    const parsed = createSchema.safeParse(input);
    if (!parsed.success) throw AppError.validation("Invalid payment data", parsed.error.flatten());
    const d = parsed.data;

    const client = await prisma.client.findFirst({
      where: { id: d.clientId, organizationId: user.orgId },
    });
    if (!client) throw AppError.badRequest("Client not found in your organization");

    if (d.invoiceId) {
      const invoice = await prisma.invoice.findFirst({
        where: { id: d.invoiceId, client: { organizationId: user.orgId } },
      });
      if (!invoice) throw AppError.badRequest("Invoice not found in your organization");
    }

    const result = await withIdempotency(
      {
        key: d.idempotencyKey ?? `payment:${user.userId}:${d.clientId}:${d.amountPaise}:${Date.now()}`,
        userId: user.userId,
        scope: "payment:create",
        payload: { clientId: d.clientId, amountPaise: d.amountPaise },
      },
      async () => {
        return prisma.$transaction(async (tx) => {
          const receiptNumber = await allocateNumber(tx, "RECEIPT");

          const payment = await tx.payment.create({
            data: {
              clientId: d.clientId,
              projectId: d.projectId ?? null,
              invoiceId: d.invoiceId ?? null,
              amountPaise: d.amountPaise,
              amountInWords: numberToWordsInr(d.amountPaise),
              method: d.method,
              utr: d.utr ?? null,
              paymentDate: d.paymentDate ? new Date(d.paymentDate) : new Date(),
              balanceOutstandingPaise: null,
              recordedBy: user.userId,
            },
          });

          const receipt = await tx.receipt.create({
            data: {
              number: receiptNumber,
              clientId: d.clientId,
              projectId: d.projectId ?? null,
              paymentId: payment.id,
              invoiceId: d.invoiceId ?? null,
              receiptDate: new Date(),
              createdBy: user.userId,
            },
          });

          // Reflect payment on the invoice (mark PAID when fully settled).
          if (d.invoiceId) {
            const invoice = await tx.invoice.findUnique({ where: { id: d.invoiceId } });
            if (invoice) {
              const paid = await tx.payment.aggregate({
                where: { invoiceId: d.invoiceId },
                _sum: { amountPaise: true },
              });
              const settled = (paid._sum.amountPaise ?? 0) >= invoice.grandTotalPaise;
              await tx.invoice.update({
                where: { id: d.invoiceId },
                data: { status: settled ? "PAID" : "PARTIALLY_PAID", version: { increment: 1 } },
              });
            }
          }

          return { payment, receipt };
        });
      }
    );

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "payments.create",
      resourceType: "payment",
      resourceId: result.data.payment.id,
      entity: {
        amountPaise: result.data.payment.amountPaise,
        clientId: d.clientId,
        receiptNumber: result.data.receipt.number,
      },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return json({ payment: result.data.payment, receipt: result.data.receipt }, 201);
  } catch (e) {
    return apiError(e);
  }
}